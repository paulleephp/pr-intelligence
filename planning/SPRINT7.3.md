# Sprint 7.3 (release 0.7.3)

Its own release, after v0.7.2.

**Branch:** `release-0.7.3`, made from `main` after v0.7.2 ships. Task PRs target it.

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
