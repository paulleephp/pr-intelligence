# Sprint 7.2: faster page loads

Its own release, after Sprint 7 + 7.1 (user, 2026-12-20).

**Releases (user, 2026-12-20):**
- **v0.7.1, released 2026-12-21 (`ef13d82`):** #191 (D22, D24, S7-T38, S7.2-T3's version bump) plus #195, which carried S7.2-T3's workflow changes. #194 had been merged without them. The rollback test passed.
- **v0.7.2:** the rest, on branch `release-0.7.2`, made from `main` on 2026-12-21. Task PRs target it.
 Sprint 7 tasks that weren't finished keep their S7 IDs, and their PRs target `sprint-7.2` too.

## S7.2-T1. Cache the HTML pages at the CDN's edge (boba, S); added by the user, 2026-12-20
Hashed files are already served from the CDN's edge, but every page load still fetches its HTML from the server. A cache rule (Terraform) keeps the pages at the edge, and each deploy and rollback clears that cache, so visitors never get old pages. The brief is in the private notes (`private/HOSTING-AND-SECURITY.md`, S7.2-T1). The workflow changes go to the user to commit.

## S7.2-T2. Paths after the design CSS move (takoyaki, XS; kimchi for the test comment): merged (#198, 2026-12-22); added by the user, 2026-12-20
D24 moves `design/`'s CSS files into `design/css/`. Fix the comments that point at them:
- **takoyaki:** `app/globals.css`, `layout.tsx`, `FilesToLookAt.tsx`, `loading/Sk.tsx`, `_lib/file-display.ts`, `_lib/surfaces.ts` and `_lib/severity.ts`.
- **kimchi:** the comment in `badge-colors.test.tsx`, committed onto the same branch.

Comments only, with no change in behaviour. `npm run check` passes.

## S7.2-T3. Version tags for releases (boba, XS–S): done, live in v0.7.1 (#194, #195); added by the user, 2026-12-20
**Why (user, 2026-12-20):** "switch to version tags". Releases get semver tags (`v0.7.0`, `v0.7.1`, …) instead of `release-YYYY-MM-DD-N`. It ships in the release used for the rollback test, so that test exercises the new tags.
**Files:** `.github/workflows/deploy.yml` and `rollback.yml` (**the user commits these**), `package.json` (`version`), and `deploy/check-site.sh` if it mentions tags.
- **The version comes from `package.json`** at the deployed commit. Each release bumps it: minor for a planned release, patch for a hotfix. `1.0.0` is the launch.
- **Tag job in `deploy.yml`:** create the GitHub release `v<version>` on the deployed sha, with generated notes. Three cases:
  - That tag already exists on the same sha (a re-run): skip, as today.
  - It exists on a **different** sha (the version wasn't bumped): fail the tag job with "Bump the version in package.json". The release stays live, untagged.
  - Check the version is plain `X.Y.Z` before using it.
- **`rollback.yml`:** accept `^v[0-9]+\.[0-9]+\.[0-9]+$`, and update the input's description. Old `release-…` tags are no longer accepted.
- **Set `package.json` to `0.7.1`**, the version of the release that ships this (user, 2026-12-20).
- **The live release gets a version tag** so it can be the rollback target: `v0.7.0` on `159bfda` (now `release-2026-12-20-4`). The PR gives the user the one command to create it. Older releases have no images, so they get no version tags.

**Out of scope:** reporting the version in `/health`; deleting the old `release-…` tags (they stay as history); renaming sprint branches.
**Acceptance:**
- `npm run check` passes.
- The workflow diff goes to the user.
- The PR states the three tag cases and the command for `v0.7.0`.
**Manual checks (user), as the rollback test:**
1. Create `v0.7.0` on `159bfda`.
2. Merge the release to `main` and deploy. The tag job creates `v0.7.1` on the merge commit.
3. Rollback to `v0.7.0`: `/health` shows `159bfda`.
4. Deploy forward (Actions → Deploy → Run workflow): `/health` shows the merge commit, and the tag job skips (`v0.7.1` is already there).
**Docs (mochi, on merge):** the private `DEPLOY.md` (tags, bumping the version, rollback by version).
**Tests (kimchi):** none.

## S7.2-T4. Finding IDs and lines without one-liner helpers (boba, XS; kimchi tests); added by the user, 2026-12-22
**Why (user, 2026-12-22, from #185):** in pattern-matching code readability comes first. Every function stays flat (none defined inside or returned by another), and there are no one-liner helpers. `#185`'s `findMatch` in `lib/diff/code.ts` is the reference.
**Files:** `lib/diff/util/finding-id.ts` and its callers: `code.ts`, `secret.ts`, `util/regex-finding.ts` (`withLine`) and `aggregator.ts` (`withFindingId`).
- **`withLine` goes:** each finder sets `line` with a plain `if` where it builds the finding. A missing line and line `0` both leave `line` out, as today.
- **`buildFindingId` and `withFindingId`:** replace them with a plain loop in `aggregator.ts`, or one named multi-line function. The ID stays `<ruleId>:<filename>[:<line>]`.
- If `finding-id.ts` ends up empty, delete it.

Refactor only: the findings and IDs for every diff stay the same. Show it with a before and after `analyzeDiff` run on the same diffs, reported to `banh-mi`. Conflict-prone: `aggregator.ts` is next to `core.ts`, so rebase before review if another rule PR merges first.
**Acceptance:** `npm run check`, `npx tsc --noEmit` and the backend tests pass.
**Tests (kimchi):** rewrite `lib/__tests__/finding-id.test.ts` for the new shape, keeping its cases: the ID with and without a line, and line `0` left out.
**Manual checks:** none.

## Also in v0.7.2 (user, 2026-12-22)
- **S7-T39** (R001 and R002 gaps): merged (#185).
- **D23, then S7-T40** ("Summary" sub-heading in Blast radius; briefs in `DESIGN-TASKS.md` and `SPRINT7-TASKS.md`): galbi designs D23 now; takoyaki builds S7-T40 after D23 merges.
