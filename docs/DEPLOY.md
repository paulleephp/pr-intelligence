# Deploying

First deploy: 2026-12-03 (`release-2026-12-03-1`).

Every merge into `main` deploys to https://prrev.you. GitHub Actions runs the checks, builds the app and copies it to the server. The server only runs the result: Caddy serves the pages from the release's `site/` folder and passes API requests to `server.js` (Hono, under systemd). Never put the server's IP, keys or tokens in this repo, in a PR or in an issue.

## First-time setup

Do these in order, before the first merge into `main` that contains `deploy.yml`.

**1. DNS.** Add an A record for `prrev.you` pointing to the server's IP, and one for `www`. Without the `www` record, Caddy keeps retrying a certificate for it. If the domain has an AAAA record, it must point to this server too, or be removed. Check with `dig +short prrev.you`.

**2. Deploy key.** Use a separate ed25519 key with **no passphrase**, only for deploys: the workflow can't type one, and the deploy then fails with "Permission denied (publickey)" even though the key matches. `ssh-keygen -p -f <key>` removes a passphrase without changing the key pair; paste the file into `DEPLOY_SSH_KEY` again afterwards. Don't reuse your personal key. Yours stays the way you log in as root; this one is only for the `deploy` user. Put its public half on the server as `/root/deploy.pub`.

**3. Server.** SSH must listen on port 22, because the firewall opens only 22, 80 and 443. As root, on a fresh Ubuntu 24.04:

    apt-get update && apt-get install -y git
    git clone -b <branch> https://github.com/paulleephp/pr-intelligence /root/pr-intelligence
    /root/pr-intelligence/deploy/setup.sh /root/deploy.pub

Use a branch that already has the `deploy/` folder: `staging` before the first deploy, `main` after it. The script is safe to run again. If apt reports that `unattended-upgr` holds the lock, let it finish (it can take 10–20 minutes on a new server).

**3b. Password login off (done on the prrev.you server, 2026-12-03; repeat on any new server, e.g. a staging one).** First copy your personal public key to root (`ssh-copy-id -i ~/.ssh/<your key>.pub root@<server ip>`) and check in a new terminal that it logs in without a password, keeping the old session open. Then, on the server:

    printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\n' > /etc/ssh/sshd_config.d/00-hardening.conf
    sshd -t && systemctl reload ssh

The `00-` prefix matters: Ubuntu images may ship `50-cloud-init.conf` with `PasswordAuthentication yes`, and the first file read wins. Check from your computer that `ssh -o PubkeyAuthentication=no root@<server ip>` fails with "Permission denied (publickey)". If you're locked out, use the VNC console in the hosting control panel.

**4. GitHub token.** On the server, put the app's token after `GITHUB_TOKEN=` in `/etc/pr-intelligence.env` (for example with `nano`). Use a fine-grained token with access to public repositories only (read-only), never one that can read private repositories: the site is public, so anyone could read any PR the token can see. Only root can read the file. After changing it later, run `systemctl restart pr-intelligence`.

**5. GitHub secrets.** In the repo, under Settings → Environments, create `production`, limit it to the `main` branch, set **Required reviewers** to yourself, and add these environment secrets:

| Secret | Value |
|---|---|
| `DEPLOY_HOST` | the server's IP |
| `DEPLOY_USER` | `deploy` |
| `DEPLOY_SSH_KEY` | the whole private half of the deploy key |
| `DEPLOY_KNOWN_HOSTS` | the line printed by the command below |

Run this on the server, with the same IP as `DEPLOY_HOST`:

    echo "<server ip> $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"

Because of the required reviewer, every Deploy and Rollback run waits for your approval (Actions → the run → Review deployments). Only you can deploy, and nobody else, including the agents' GitHub App, can start a Rollback.

**6. Branch protection.** Make `checks` a required status check. Protect `main` with a ruleset as well: require a pull request, and let only you merge, push or bypass. Every agent pushes through the same GitHub App, and anything that lands on `main` runs with the deploy key.

**7. Vercel.** Once the new site works, disconnect the repo from Vercel, or it may keep deploying there too.

## First deploy

Merge into `main` and watch the Deploy workflow in the Actions tab. Then check:

    curl -I https://prrev.you                # 200, no x-powered-by
    curl -I http://prrev.you                 # redirects to https
    curl -i -X POST https://prrev.you/api/pr # 405

After each deploy, the workflow checks the public site: the home page and both API routes with a real PR. If that fails, the workflow fails and the release gets no tag, but it stays live. Look at the failed step: a 401 means a wrong `GITHUB_TOKEN`, and a certificate or DNS error isn't the release's fault. If the release is at fault, roll back. On the server, `free -m` and `systemctl status pr-intelligence` show the memory used.

To see which commit is live at any time:

    curl https://prrev.you/health            # {"status":"ok","release":"<commit sha>"}

The same URL is the one to give an uptime monitor, if you add one.

## Later deploys

- Merging into `main` is all it takes. To deploy `main` again without a merge, start the Deploy workflow by hand (Actions → Deploy → Run workflow).
- Each release that passes its checks gets a tag such as `release-2026-12-03-7`, listed on the repo's Releases page.
- Only one deploy runs at a time. If several merges land while one is running, GitHub cancels the ones in the middle and deploys the newest, which contains them all. A cancelled run there is normal.
- **Deploys don't update Caddy, the systemd service or Node.** After a change to `deploy/Caddyfile`, `deploy/pr-intelligence.service`, `deploy/pr-intelligence-restart.service`, `deploy/pr-intelligence-restart.path`, `deploy/setup.sh` or `.nvmrc`, run `setup.sh` on the server. From the repo on your own computer, with root SSH access set up (step 3b):

      DEPLOY_HOST=<server ip or ~/.ssh/config alias> deploy/server-setup.sh main

  The script logs in as root, shows which `deploy/` files and `.nvmrc` change, and asks before it does anything. On the server it fetches, checks out `origin/<branch>` without a local branch, and runs `deploy/setup.sh /root/deploy.pub`; it stops if the server checkout has uncommitted changes or the branch moved after you confirmed. Afterwards it checks the live site. It runs only from your computer, never from GitHub Actions, so GitHub never holds root access. Don't put the address in the repo; a `Host` alias in `~/.ssh/config` saves typing it.

  This restarts the app, so expect a few seconds of downtime. If a release needs the new Caddyfile or a new Node version, do this **before** merging into `main`, from `staging` (`deploy/server-setup.sh staging`), and check that the live site still works. To undo it, run it again with `main`, which still has the old files.

  Neither the `app` user nor the `deploy` user can run sudo; a deploy restarts the app through a systemd path unit instead. If `setup.sh` says a user can still run sudo, remove that user's rule from `/etc/sudoers` or `/etc/sudoers.d` and run it again.

## Rolling back

If a new release doesn't answer within 30 seconds, the server goes back to the previous one by itself and the workflow fails. For a release that starts but is wrong:

- **Normal way:** revert the bad commit and merge the revert into `main`.
- **Quick:** Actions → Rollback → Run workflow, from `main`, with the tag to go back to. It takes seconds, without a rebuild, and works for the 3 releases kept on the server. Releases from before the static pages have no `site/` folder; the Caddyfile then passes everything to the app, so they work too.
- **Older releases:** open that release's Deploy run and choose "Re-run all jobs", which rebuilds it. GitHub allows this for 30 days after the run.

With either of the last two, the bad commit is still in `main`, so revert it before the next merge.

Deploy and Rollback share one queue, and GitHub keeps only one waiting run. A Rollback started while a deploy waits for approval replaces that deploy, and a merge during a Rollback replaces any run that was waiting. Check the Actions tab afterwards and start the replaced run again if you still want it.

## Logs

    journalctl -u pr-intelligence -f               # the app, live
    journalctl -u pr-intelligence --since "1 hour ago"
    journalctl -u caddy -n 100                     # HTTPS and certificate problems

There is no access log on purpose: a request can carry a user's API key. Don't add a `log` directive to the Caddyfile.

## Limit per visitor

The app limits requests per visitor by the address Caddy puts in `X-Forwarded-For` (`lib/rate-limit.ts`). Caddy replaces any value the visitor sends, so it can't be faked. If a CDN or another proxy is ever put in front of the server, all visitors would share its addresses, so the limit has to change first. A restart clears the counts.

## If the deploy key leaks

Make a new key (step 2), run `setup.sh` with its public half, which replaces the old one, and update `DEPLOY_SSH_KEY`.
