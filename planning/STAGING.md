# Staging site

**Status:** planned; approved by the user, 2026-12-04. **Order:** Sprint 6 release → regression tests RT1 (`REGRESSION-TESTS.md`) → this → Sprint 7's AI work.
**Why (user):** "should we set up staging deployment on the same server, protected by password when attempting to access it via web browser?" A version can be tried on the real server before it goes live, above all before users send API keys.

**Goal:** a merge into `staging` deploys to `https://staging.prrev.you`, which asks for a username and password. A merge into `main` deploys the live site, as today.

**Doesn't protect against:** mistakes in the Caddyfile or `setup.sh`, because both sites share one Caddy (RT1 covers the Caddyfile), and problems with the server itself.

## ST1. Staging on the server (boba, M)
**Depends on:** #109 and RT1 merged, and the Sprint 6 release live.

**Separate from the live site**
- Its own folder, port, systemd units, env file, app user and deploy user with its own key. The staging deploy user can't write to the live site's folder or restart it, and the other way round.
- The same scripts for both, with the site's name as a parameter, not copies: `setup.sh`, `release.sh`, `check-site.sh` and the systemd units. Today paths, port and user are fixed in them.
- **Memory:** the server has 1 GB, and the live app may use up to 700 MB today. Measure both on the server (the user runs the command), then set caps so that staging can't push out the live site, Caddy or SSH. If memory runs out, staging is the one that stops.

**Password**
- Caddy's `basic_auth` covers everything on the staging site, including the API and `/health`.
- The username and password hash are only on the server, never in the repo. The PR says how the user creates the hash.
- **A missing or broken staging password must never stop the live site.** Caddy refuses to start with an invalid configuration, so staging's settings have to be optional, for example a separate file that the Caddyfile imports if it exists. Without a password, the staging site isn't served at all.
- Caddy doesn't pass the password on to the app, and there is still no access log.
- Staging tells search engines not to index it (`X-Robots-Tag: noindex`).

**Deploy**
- A push to `staging` runs the same checks and build, then deploys to staging. It gets no release tag, and staging and live deploys don't cancel or block each other.
- A `staging` environment on GitHub, limited to the `staging` branch, with its own secrets. No approval needed, unlike `production`.
- The site check after the deploy needs the password. It comes from a secret and never shows in the log or the process list.
- Staging has its own `GITHUB_TOKEN` in its env file. If both tokens belong to one GitHub account, they share GitHub's request limit.

**Acceptance**
- `https://staging.prrev.you` gives 401 without the password, on `/`, `/health` and `/api/pr`, and works with it.
- After a merge into `staging`, staging shows the new commit and the live site still shows the old one.
- A failed staging deploy, or staging without a password, changes nothing on the live site.
- Rollback of the live site works as before.

**Manual checks:** the PR has exact steps for the user, before and after `setup.sh`, with a way back. Nothing heavy is run on the Mac.

**The user does:** a DNS record for `staging.prrev.you`, the password, the `staging` environment and its secrets on GitHub, a second token, and one run of `setup.sh`.

## ST2. Tests and docs
- **kimchi:** RT1 also covers the staging part of the Caddyfile: 401 without the password, 200 with it, and the live site still works when staging's settings are missing.
- **mochi, after merge:** `docs/DEPLOY.md` (setup, secrets, release steps through staging), AGENTS.md (decision 19, branches).

**To decide with the privacy page:** staging also receives PR links. It should follow the same rules as the live site, or not record anything (`METRICS-AND-PRIVACY.md`).
