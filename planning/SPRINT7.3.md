# Sprint 7.3 (release 0.7.3)

Its own small release, after v0.7.2: the staging sync (S7.3-T1) and the switch to pnpm (S7.3-T2; user, 2026-12-26).

**Branch:** `release-0.7.3`, made on 2026-12-26 from `release-0.7.2` (main at v0.7.2 plus two doc commits). Task PRs target it.

## S7.3-T1. Keep `staging` in step with `main` after each release (boba, XS); added by the user, 2026-12-20 — **merged (#247, 2026-12-25)**; works only while `staging` → `main` uses a merge commit; manual checks 1–2 after the next merge to `main`
**Why (user, 2026-12-20):** each `staging` → `main` merge creates a merge commit that exists only on `main`. The next sprint branch starts from `main`, so its PR into `staging` lists all those old merge commits as new (#191 showed #78, #97, #126 and #190).
**Files:** a new workflow, `.github/workflows/sync-staging.yml`. **The user commits it**, because the App can't push workflows.
- **Trigger:** on every push to `main`, push `main` to `staging` as a **fast-forward only**: `git push origin HEAD:staging`, never `--force`.
- **If `staging` has commits that `main` lacks,** the push fails and the job fails with a clear message. Nothing is overwritten.
- **Permissions:** `contents: write` on this job only. Use a concurrency group, so two quick merges don't race.
- **Pin actions by commit sha,** as the other workflows do, and use `persist-credentials` only where the push needs it.
- **Don't let the push start a deploy or another release.** A push with `GITHUB_TOKEN` doesn't trigger other workflows; confirm none needs it.
- **If `staging` is protected,** say in the PR which bypass the Actions bot needs. That setting is the user's call.

**Out of scope:** changing the merge method for `staging` → `main`, or how sprint branches are made.
**Acceptance:** the workflow passes `actionlint` or a YAML check if one is available, and the PR states the expected behaviour.
**Manual checks (user):**
1. After the next `staging` → `main` merge, the job runs, and `git rev-list --count origin/main..origin/staging` and the reverse both give 0.
2. The next sprint PR into `staging` shows only its own commits.
**Docs (mochi, on merge):** the release steps in the private `DEPLOY.md`.
**Tests (kimchi):** none.

## S7.3-T2. Switch from npm to pnpm (boba, S; workflow commit by the user); prioritized by the user, 2026-12-26 — **merged (#256, 2026-12-26)**; Corepack is installed in the image (Node 26 dropped it); commands drop the literal `--` (`pnpm run dev -p 3100`, `pnpm run e2e --live`); docs switched (b93e808)
**Why (user, 2026-12-24):** six worktrees each hold about 337 MB of `node_modules` (about 2 GB). pnpm's shared store links packages, so installs are fast and small, and it's stricter about imports a package doesn't declare. The runtime stays Node (Bun declined).
**Branch:** `release-0.7.3-s7.3-t2` from `origin/release-0.7.3`; PR into `release-0.7.3`.
**Scope:**
- `pnpm-lock.yaml` from `pnpm import`; check that the resolved versions match the old `package-lock.json`, then delete `package-lock.json`.
- **pnpm through Corepack (mochi's default; the user can change it):** a `packageManager` field (`pnpm@<version>`) in `package.json`, so everyone gets the same pnpm with nothing extra to install. Say in the PR if Corepack gets in the way.
- **Version:** `package.json` `version` → `0.7.3`, so the deploy tags `v0.7.3`.
- **Dockerfile:** the install step uses pnpm (`corepack enable`, `pnpm install --frozen-lockfile`), and the image still builds the same `build/`.
- **Scripts:** anything that calls `npm ci` or `npm run` (e.g. `scripts/`, `e2e`, `package.json` scripts) works under pnpm. If pnpm's strictness shows an undeclared import, add the dependency instead of loosening pnpm.
- **CI** (`.github/workflows/`): pnpm setup and `pnpm install --frozen-lockfile`, with the pnpm store cached. The App can't push workflow files: prepare the change on the branch and send the user the exact file diff to commit and push.
- **Docs (mochi, from your list):** `npm ci` / `npm run` in AGENTS.md, CODER.md, TESTING.md and README. Send mochi every place and the new commands.

**Out of scope:** Bun, other dependency upgrades, changing the Node version.
**Acceptance:** under pnpm, run once: `pnpm install --frozen-lockfile`, `pnpm run check`, `npx tsc --noEmit` (or `pnpm exec tsc --noEmit`), the test suite, `pnpm run build`, and `pnpm run e2e` (watched for hangs, as AGENTS.md says). CI is green with the user's workflow commit.
**Manual checks (user):**
1. After merging, each agent's worktree: delete `node_modules`, then `pnpm install`. Note the size drop.
2. After the v0.7.3 deploy, the deploy is green, `v0.7.3` is tagged, and https://prrev.you/health reports the new commit.

**Tests (kimchi):** none new; the existing suite must pass under pnpm.
