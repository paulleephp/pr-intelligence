# Sprint 7.2: faster page loads

Its own release, after Sprint 7 + 7.1 (user, 2026-12-20).

**Releases (user, 2026-12-20):**
- **v0.7.1, released 2026-12-21 (`ef13d82`):** #191 (D22, D24, S7-T38, S7.2-T3's version bump) plus #195, which carried S7.2-T3's workflow changes. #194 had been merged without them. The rollback test passed.
- **v0.7.2:** the rest, on branch `release-0.7.2`, made from `main` on 2026-12-21. Task PRs target it.
 Sprint 7 tasks that weren't finished keep their S7 IDs, and their PRs target `sprint-7.2` too.

## S7.2-T1. Cache the HTML pages at the CDN's edge (boba, S): **merged (#212, 2026-12-23)**; pages without a query string are cached at the edge, and each deploy and rollback clears both releases' pages by URL; the user's checks after the apply and the first deploy are on the board; added by the user, 2026-12-20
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

## S7.2-T4. Comments on the finding-id helpers (boba, XS); added by the user, 2026-12-22
**Rescoped by the user (2026-12-22):** "the requirement lost its meaning during conversation. undo everything. just add comments on what each function does in finding-id.ts". The refactor (#199) is closed without merging.
- A comment above `withLine`, `buildFindingId` and `withFindingId` in `lib/diff/util/finding-id.ts` saying what each does. No code or test changes.
- The #185 readability rule is for pattern-matching code; it doesn't apply to small helpers like these.

**Acceptance:** `npm run check` passes. **Tests:** none. **Manual checks:** none.

## S7.2-T5. No null slots: the per-file reports leave the analysis response (boba, S; tests kimchi): **merged (#204, 2026-12-22)**; added by the user, 2026-12-22
**Why (user, 2026-12-22):** "when nothing is found, the analysis must not list it as `\"something\": null`. The absence of a key means nothing was found." Every scanned JS/TS file sends a `code` entry with 5 null slots and a `secret` entry with 4, plus a `category` entry, often empty. boba measured on the 30 PRs in #203: next.js #103355 goes from 126 KB to 58 KB raw (8.2 KB to 4.7 KB gzipped) just by dropping the all-null entries.
**Decision (user, 2026-12-22): remove the lists.** The page never reads `analysis.code`, `analysis.secret` or `analysis.category`, and the same findings are already in `aggregate.findings`.
- Take `code`, `secret` and `category` out of the analysis response: the type (`lib/types/pr/metadata.ts`) and the Zod schema (`lib/schemas/pr-analysis.ts`). `analyzeDiff` may still build the per-file reports internally to make `aggregate`; they just aren't returned.
- No other change to `aggregate`, `blastRadius`, `reviewSize`, `unscannedFiles` or `filesToReview`. Top-level values that mean "none" and that the page reads (e.g. `overallSeverity: null`) stay as they are.
- New shapes from now on follow the same rule: optional keys or lists of findings, never fixed nullable slots (`docs/DESIGN-DECISIONS.md`, "A missing key means nothing was found").
- Check `scripts/ai-eval/` (#203) still type-checks if it reads these fields.

**Order:** before S7-T1 (user, 2026-12-22). Both edit conflict-prone files (`lib/types/pr/metadata.ts`, `lib/schemas/pr-analysis.ts`); S7-T1 starts from `release-0.7.2` after this merges. S7-T2 doesn't touch them and may start alongside.
**Acceptance:** the analysis response for a PR has no `code`, `secret` or `category` keys; the page shows the same results as before; `npm run check`, `npx tsc --noEmit` and the tests pass. Report the size before and after for next.js #103355 in your message to mochi.
**Tests (kimchi):** tests that assert the per-file reports in the response move to the internal functions or to `aggregate.findings`; the schema rejects nothing the page needs.
**Manual checks:** none beyond e2e (`npm run e2e`, once).

## S7.2-T6. The diffs leave the analysis response (boba, S; tests kimchi): **merged (#211, 2026-12-23)**, next.js #103355's response 1.08 MB → 55 KB; added by the user, 2026-12-22
**Why (user, 2026-12-22):** "if PR diffs are not used in frontend, ... not needed". `changedFiles[].patch` is 89% of the analysis response (next.js #103355: about 1.06 MB of 1.08 MB, boba's S7.2-T5 measurement), and nothing under `app/` reads it.
- The server keeps using the patches for the analysis; only the response changes. Each `changedFiles` entry in the response has `filename`, `status`, `additions` and `deletions`, nothing else. Use a separate response type and Zod schema for it, so the server-side `ChangedFile` (with `patch`) stays as it is.
- Nothing else in the response changes. The AI payload (S7-T1, S7-T3) is built on the server and doesn't need patches in the response.
**Order:** after S7.2-T5 (#204) merges, before S7-T1 (same conflict-prone files: `lib/types/pr/metadata.ts`, `lib/schemas/pr-analysis.ts`).
**Acceptance:** no `patch` anywhere in the analysis response; the page shows the same results; `npm run check`, `npx tsc --noEmit` and the tests pass; `npm run e2e` once. Report next.js #103355's response size before and after to mochi.
**Tests (kimchi):** the exact-key test from S7.2-T5 also covers the `changedFiles` entries; tests that read `patch` from the response move to the server-side functions.
**Manual checks:** none beyond e2e.

## S7.2-T7. A CDN setting, changed on its own — **declined (user, 2026-12-23): the setting stays as it is**; added 2026-12-23
Found while preparing #212. The brief is in the private notes (`private/HOSTING-AND-SECURITY.md`, S7.2-T7).

## S7.2-T8. Results layout: balanced columns, and Files by severity only with file findings (takoyaki + galbi, S; tests kimchi): **merged (#213, 2026-12-23)**; added by the user, 2026-12-23
**Why (user, 2026-12-23, found while checking #209):** from 1024 px, D22's columns are fixed (left: Project info, Risk indicators; right: Line changes, Files by severity, Files by type), and Blast radius spans both below them. When the right column is taller, a large empty space opens under Risk indicators, about the height of Files by type in the user's screenshot. A bug makes it worse: `hasFindings = aggregate.totalFindings > 0` in `app/components/PRResults.tsx` counts R008 (the whole-PR review size), so Files by severity appears with Critical to Low all 0.
**Decision (user, 2026-12-23):** simple, so no design-first PR: galbi updates the prototype in `design/` and takoyaki fixes `app/` in parallel, on **one branch, one PR**.
- **Files by severity:** show it only when at least one file has a finding (D3's intent): test the file-level severity counts (`aggregate.fileSeverityCounts`), not `totalFindings`.
- **Balance the columns** from 1024 px with a fixed rule, no masonry and no height measuring: put Files by type in whichever column the rule makes shorter, e.g. under Risk indicators when Files by severity is shown, and under Line changes when it isn't. galbi and takoyaki agree the rule; the prototype (`grid-states.html`) and the app match. Below 1024 px the one-column order stays. The skeleton follows the same rule if it shows these cards.
- Reading order: say in the PR whether the DOM order changes, since screen readers follow it.
**Rule (galbi and takoyaki, 2026-12-23; design a27c1fa):** from 1024 px, when Files by severity is shown, Files by type ends the left column, under Risk indicators; otherwise it ends the right column, under Line changes. Below 1024 px the one column keeps D16's order, Files by type last. Files by type is rendered twice, one copy hidden per width (`display: none`), with no CSS `order`, so screen readers and Tab follow what's on screen; from 1024 px the reading order is the left column, then the right. No new tokens. Docs on merge (mochi): `docs/DESIGN-DECISIONS.md` and STYLEGUIDE.md.
**Branch:** `release-0.7.2-s7.2-t8`, owned by **takoyaki**, the only one who pushes. galbi commits `design/` changes in their own worktree and sends takoyaki the SHA; takoyaki cherry-picks it. One PR into `release-0.7.2`, titled for both.
**Tests (kimchi, after review):** Files by severity is hidden when only R008 fired and shown with any file finding; e2e at 1024 and 1280 px, with fixtures#14 and a PR with no file findings: the taller column fills the grid, and moving Files by type to the other column wouldn't balance them better (user, 2026-12-23, replacing "no gap taller than the grid gap": a fixed rule can't make the columns end together).
**Manual checks (user):** how it looks at 1024 and 1280 px, with the PR from the screenshot.

## S7.2-T9. Markdown leaves the review: one "not scanned" line, naming AI spec folders (boba + takoyaki, S; tests kimchi) — **dropped (user, 2026-12-23): #216 closed without merging and all its work thrown out**; kept below as a record; added by the user, 2026-12-23
**Why (user, 2026-12-23):** on PRs like impulzo/sigi_agrisas#129, AI-written Markdown swamps the review: 22 `.md` files (720 lines) against 21 JS/TS files (508 lines), all from OpenSpec's per-change `proposal.md`, `design.md`, `tasks.md` and `specs/` folders. "md files do not need to be accounted for the overall state of the PR analysis… I don't think these md or mdx requires review." Flagging them helps, since they aren't scanned.
- **`.md` and `.mdx` files leave "Files to review"** and every count and total of the analysis (files by type, line changes, file counts, review size is already JS/TS only). No content is read.
- **One whole-PR line instead, with no severity:** e.g. "22 Markdown files, not scanned (OpenSpec: 4 changes)". It names AI spec folders found by path only: `openspec/`, `.kiro/specs/`, `.specify/` (path list in `lib/diff/regex/paths.ts`; a plain list, not a regex, if that's simpler). Changes counted by their folder under `openspec/changes/` (archived ones included). No line when the PR has no Markdown.
- Where the line sits and its wording: takoyaki proposes, next to the other "not scanned" information; galbi updates `design/` on the same branch by SHA if the user wants it designed (as S7.2-T8).
- Absence means not found: no `markdown: null` or zero-count fields; leave the key out.
**Decided (user, 2026-12-23): takoyaki's proposal as below, Markdown leaves the Changed files table too, and no design step.** takoyaki's proposal: the line sits at the bottom of the Line changes card (always shown, and its counts are the ones that drop the Markdown), in the faint style of the "Not scanned: …" note; not under Files by severity, which is hidden when no file has a finding (S7.2-T8). Wording: "Not counted: 22 Markdown files, not scanned (OpenSpec: 4 changes)"; singular "1 file" / "1 change"; several tools joined, e.g. "(OpenSpec: 4 changes, Kiro: 2 specs)"; no brackets without a spec folder.
**Backend done (boba, b2b5107 on the branch, 2026-12-23):** Markdown is split off before the summary, the analysis and the table are built (it leaves the Changed files table too). The response gains `markdown?: { files, specTools?: [{ tool: openspec | kiro | spec-kit, folders? }] }`, keys left out when absent; sigi_agrisas#129 gives 22 files, OpenSpec 4 changes, 29 of 51 files left. Decisions: the pattern is in a new `lib/diff/regex/markdown.ts` (`paths.ts` is 8.7 KB, near the 10 KB limit), also reused by blast radius's `DOCS_PATTERNS`; spec folders are a plain list in `lib/diff/constants/spec-folders.ts`, found at the root or inside any package (e.g. `apps/web/openspec/`). Counted: OpenSpec changes (folders under `openspec/changes/`, archived included) and Kiro specs (folders under `.kiro/specs/`). Spec Kit (`.specify/`) is named without a count, since its specs live in a root `specs/` folder the brief doesn't name (kept that way, user 2026-12-23: `specs/` is too common a name); a tool whose Markdown sits only outside a change folder (e.g. `openspec/specs/`) is named without a count too.
**Branch:** `release-0.7.2-s7.2-t9`, owned by boba (backend first: the response carries the Markdown summary); takoyaki sends the frontend commits by SHA. One PR.
**Docs (mochi, on merge):** DESIGN-DECISIONS (scope), FEATURES, and KNOWN-LIMITATIONS: a JS/TS file renamed to `.md` leaves the review along with its removed code (banh-mi, #216 review).

## S7.2-T10. Header mark and wordmark link home (takoyaki, XS; tests kimchi) — **merged (#220, 2026-12-23)**; added by the user, 2026-12-23
**Depends on:** D26 merged (galbi's hover and focus look); #214 merged (done; it touches `app/components/Header.tsx` and `Header.test.tsx`).
The mark and "PR Intelligence" wordmark become one link to `/` on every page, the 404 page included. Accessible name "PR Intelligence, home" or as D26 shows; the GitHub link stays. **Release (user, 2026-12-23): v0.7.2.**

## S7.2-T11. Phones don't download the drawings they hide (takoyaki, XS; tests kimchi); added by the user, 2026-12-23 — **merged (#221, 2026-12-24)**
**Why (#214 review, 2026-12-23):** React 19's prerender adds `<link rel="preload" as="image">` for every image that isn't lazy, so phones fetch 4 small machine SVGs that their layout hides. The user chose to stop the download, not just lower its priority (`fetchPriority="low"` was the other option).
- The machine drawings hidden below their breakpoint aren't preloaded or fetched on phones, e.g. `loading="lazy"` on those `<img>` (a lazy image that's `display: none` isn't fetched, and the prerender adds no preload for it). Drawings that phones show stay eager.
- Nothing changes in how the page looks at any width.
**Tests (kimchi):** the prerendered `index.html` has no image preload for the hidden drawings; the shown ones keep theirs.
**Manual check (user):** at 375 px in DevTools Network (Disable cache), the hidden machine SVGs aren't requested; at 1280 px they all load and nothing shifts.

## S7.2-T13. Part 2 runs on the user's Claude plan (boba; user, 2026-12-24) — **merged (#223, 2026-12-24)**
The user wants Part 2 to send what a visitor sends with "Ask Claude". In `scripts/ai-eval/part2/`:
1. `claude.ts` runs `claude -p` (Claude Code, the user's plan) per case instead of the Anthropic SDK: the system text and the case go together as one user message, exactly as S7-T3 will hand them over; tools off, output as JSON, model `claude-opus-5-5`; Claude Code's own coding prompt replaced with a short neutral one. No key is read or set; the user is signed in to Claude Code already.
2. Record tokens and cost from Claude Code's JSON (`usage`, `total_cost_usd`; input, cache and output tokens) per case, and print the totals at the end of a run. Drop the count-tokens estimate (it needs an API key): without `--yes`, print what would run.
3. Add `--limit <n>` so the user can try one case before the 30.
4. Remove the SDK devDependency if nothing else uses it; update the run notes for mochi (README text goes to mochi).
Braintrust logging, scorers, ratings and the report stay as they are. Tests by kimchi.
5. **Split (user, 2026-12-24):** `run.ts` becomes an ask step: it sends the cases with `claude -p`, scores them locally with the same scorers, and writes only `data/part2-run<k>.jsonl`, with no Braintrust. A new `upload-cli.mts`, run by the user with their Braintrust key, reads that file and logs it as the run's experiment, then the human-review score and `data/part2-run<k>-experiment.json` as before. Whether boba runs the ask step on the user's plan is the user's call.
Blocked by: nothing.

## S7.2-T14. R002 catches removed `hasAnyPermission` checks and removed "unauthorized" throws (boba; tests kimchi); added by the user, 2026-12-24 — **merged (#224, 2026-12-24)**
Found in Part 2's one-case trial: a PR (case #1's) removes four checks of the form `if (!(await user.hasAnyPermission([...]))) throw new UnauthorizedException(...)` from one file, and none are flagged. R002 matches `hasPermission` only as a whole word, and doesn't look for a removed throw at all.
1. Add `has(Any|All)Permission(s)` to R002's patterns.
2. A removed `throw new (Unauthorized|Forbidden)(Exception|Error)` counts as a removed check, on removed lines only, so newly added checks aren't flagged as "logic changed".
3. `npm run rule-eval` before and after, results saved; RULES and KNOWN-LIMITATIONS text to mochi.
4. **Wider vocabulary (user, 2026-12-24, beyond the first brief):** permission, role and access calls by common names (`hasRole`, `isAllowed`, `canAccess`, `checkPermissions`, `requireAuth`, `authorize`, …) and the forms of CASL, Casbin, AccessControl, node-acl and Oso; guard and open-route decorators (`@UseGuards`, `@Roles`, `@Authorize`, `@Public`, …). Case-sensitive. A removed throw counts only when the file has more removed than added (banh-mi's review). On the 30 Part 1 PRs, R002 goes from 0 to 4 findings, all real auth changes.
5. **Tightened (user chose "tighten all", 2026-12-24):** out: canRead/canWrite/canExecute/canPerform, `validate…`, ensureOwner/assertOwner; `.enforce(` only on an enforcer (Casbin's `e.enforce(` left out); `authorize(` only as a bare call, plus `oso.authorize(` (user, 2026-12-24); isPermitted/isGranted whole-word; isAbleTo + access verbs only. The substring patterns `if (!user.hasPermission` and `if (user.isAdmin` are gone (they flagged `hasPermissionsCache`, `isAdminPanelOpen`).
Not in scope: R002 still reports only the first match per file (`authPatterns: Pattern | null`); reporting every removed check changes `metadata.ts`, the schema and the UI, and is for the user to scope.
After it merges, new findings from that PR need new Part 2 cases with labels the user confirms (boba asks the user how).
Blocked by: nothing.

## S7.2-T15. R002 reports every removed check, not just the first per file (boba; design galbi D27; frontend takoyaki; tests kimchi); added by the user, 2026-12-24 — **step 1 merged (#228, 2026-12-24)**
Why (user): "removing 1 is very differently nuanced than removing 20." Today `authPatterns: Pattern | null` keeps only the first R002 match in a file.
1. **Backend (boba):** `CodeAnalysis.authPatterns` becomes a list of every removed or changed check in the file, each with its own line and evidence; the aggregate findings and the rule counts include each one. Touches the conflict-prone `lib/types/pr/metadata.ts` and `lib/schemas/pr-analysis.ts`. No empty-list or null slots in the response (absence means not found).
   **For D27 (galbi, #226):** each R002 entry also says whether the check was removed or changed, and a removed one carries its line number in the old file (today findings on removed lines have no line). Field names are boba's; the UI labels them "Old line 88" and "Line 52".
2. **Design first (galbi, D27):** how a file with many R002 findings reads, so 20 removed checks in one file say "20" at a glance without 20 near-identical rows.
3. **Frontend (takoyaki):** builds D27 once it merges.
4. `npm run rule-eval` before and after; the KNOWN-LIMITATIONS "one finding per file" line goes.
Blocked by: nothing (#224 and D27 #226 merged, 2026-12-24).
**Step 1 in review (boba, #228, 2026-12-24):** each R002 finding has `change: "removed" | "changed"`; a removed one has `oldLine` (no `line`), a changed one `line` (no `oldLine`); IDs `R002:<file>:old<n>` / `R002:<file>:<n>`; rule and severity counts count each finding; the patch parser records `removedLineNumbers`. Decisions: a removed throw within 3 old lines below a removed check counts as part of it (else 20 checks showed as 40); both passes always run, so a file can show "8 removed · 2 changed", and a check edited in place shows one removed (old line) plus one changed (new line). On the PR that prompted this: 109 R002 findings in 22 files.
**User decisions (2026-12-24, after banh-mi's review):** (a) a check edited in place (a removed and an added check line in the same hunk matching the same pattern) is **one "changed" finding** at the new line, not removed + changed; (b) **checks that are only added aren't flagged at all**; only removed or edited checks are. Exception (user, 2026-12-24, with kimchi): an added route-opening decorator (`@Public()`, `@AllowAnonymous()`, `@SkipAuth()`) is reported as change "removed" ("route made public"), since it takes protection off a route; it carries its new-file `line`, no `oldLine`, id `R002:<file>:<line>`. Severity stays high for all of R002. Possible later task, not briefed: edited checks at medium if they prove noisy. Built in 878ed9b (boba): removing a route-opening decorator isn't flagged (stricter route; boba's call). Motivating PR: 80 R002 findings in 20 files (79 removed, 1 changed); Part 1's 30 PRs: 4 → 0 (all were added-only); rule-eval unchanged. R002 moves to `lib/diff/auth-checks.ts`. A check removed and a different one added elsewhere gives one "removed" finding and nothing for the added one. Moved lines give no finding, and moved lines are matched by count (12 removed + 1 re-added → 11 removed; banh-mi). #229 keys finding rows by `finding.id` so #228 can merge before step 3.

## S7.2-T16. Part 2 rating gets a fourth level, "partly useful" (boba, XS; tests kimchi); added by the user, 2026-12-24 — **merged (#227, 2026-12-24)**
The human "rating" score in Braintrust goes from three levels to four: **useful 1, partly useful 0.67, obvious 0.33, wrong 0**. "Partly useful" is for an explanation that helps but is vague, or useful with one wrong detail. Change `part2/human-review.ts`, the `Rating` type, `ratings.ts` (values back to names) and the report's rating counts.
The project already has a three-level "rating" score from the one-case trial, and `ensureHumanReviewScore` leaves an existing score unchanged. Make the upload replace its categories (Braintrust's REST API, if it allows it), or say what the user must do by hand in Braintrust. No run has been rated yet, so no ratings are lost.
Blocked by: nothing (`part2/` doesn't overlap #224).

## S7.2-T17. Summary counts once per rule per file (boba; tests kimchi; for D28); added 2026-12-24 — **merged (#231, 2026-12-24)**
D28 (#230) counts every total once per rule per file. In the response: `aggregate.totalFindings`, `severityCounts` and `ruleCounts[].count` count a rule once per file (as before S7.2-T15; R008 stays 1 per PR), and each rule count also says how many checks it covers (e.g. `checks: 80`, left out when equal to `count`; `count` is already the number of files), for hints like "80 auth checks in 20 files". Per-file numbers (D27's "20 checks removed", the Changed files hint "20 auth checks") are counted on the page from `aggregate.findings`, as D27 already groups lines there (banh-mi). `aggregate.findings` keeps every check. Overall risk and files by severity are unchanged.
Blocked by: nothing (#228 merged).

## S7.2-T18. Each changed file carries its GitHub diff anchor (boba, XS; tests kimchi; for D28); added 2026-12-24 — **dropped (2026-12-24):** takoyaki computes the anchor on the page with `crypto.subtle` (a small hook, once per analysis; the name stays plain text until the hash is ready or if hashing isn't available), so the response and the conflict-prone schema don't change and cached analyses get the link too.
D28 (#230) links each R002 file to `https://github.com/<owner>/<repo>/pull/<n>/files#diff-<SHA-256 hex of the path>`. SHA-256 in the browser is async only, so the server adds the anchor (e.g. `diffAnchor: "diff-<hex>"`, name boba's) to each `changedFiles` entry, computed from the file's current path (GitHub hashes the new path of a renamed file). The page builds the URL from the PR URL it already has. Touches the conflict-prone `lib/schemas/pr-analysis.ts`.
Blocked by: #231 (S7.2-T17) merged.

## S7.2-T19. Part 2 redesign: one message per PR, pointing at lines only (boba, code and tests); decided by the user with boba, 2026-12-24 — **merged (#233–#237, 2026-12-24)**
**As delivered** (the user changed the unit several times on the day; the plan below is the first brief, kept as a record). Current behaviour is in `scripts/ai-eval/README.md`, "Part 2":
- #233: one finding per message, its snippet crossing hunks with `@@` headers; the flagged line marked; areas per rule (`part2/areas.ts`); "snippet-only" removed from the scoring; stored cases trimmed to evidence, change and `line` or `oldLine`; 37 cases on Hugging Face.
- #234: **one message per PR**, JSON in and out; findings grouped by area, **at most 5 per area**, spread across files (one per file in turn), the rest left out and counted in `omittedFindings`. The eval applies the same cap. The user's reasoning: every finding needs the same care whatever the count ("all it takes is one mistake"), so the cap spreads over files rather than taking the first five.
- #235: overlapping snippets in a file are merged, with `[id]` in the gutter; `changedFiles` and `otherFiles` (auth-pattern added lines in files with no finding sent), from `data/part2-pr-files.jsonl` (fetched once, read-only, uploaded by the user).
- #236: snippets take in the hunks just before and after the flagged hunk (up to 40 lines either side), since a replacement `@Authorize` one hunk above a removed check was 2 lines out of reach at ±5; **a PR whose JS/TS patches total at most 20,000 characters is sent whole** (`wholePatch: true`; 23 of the 30 PRs). No PR links for Claude to fetch itself (tool turns, cost, public repos only).
- #237: `--skip <n>`.
- **boba writes the AI-eval tests** for boba's own changes under `scripts/ai-eval/` (user, 2026-12-24); kimchi isn't needed there.

**First brief:**
**Why:** a snippet is cut to its own hunk. On the motivating PR, GitHub puts each method's new `@Authorize` decorator in an earlier hunk than the removed check in its body, so no single-finding snippet shows the replacement, even at ±100 lines.
1. **Point at lines only.** The message carries the diff, marks the lines our rules flagged and names the area (e.g. authorization). It doesn't carry our claim: no rule condition ("check potentially removed"), no severity, no message. Reword the prompt and the scoring to match: drop the "is the rule's concern real" framing.
2. **One message per PR**, holding the patch of every non-test JS/TS file, flagged or not. Left out: test and fixture files (S7-T1's list), config files (`*.config.*`, rc files), package manifests and lock files, Terraform and anything else outside JS/TS. Claude answers per flagged line; each answer is scored against its label as before.
3. **Cases 31–37** (club.resolver.ts in the motivating PR), labels approved by the user: all likely-harmless with the description. Without it: unclear-from-diff for 31–33 and 37, likely-harmless for 34–36. Add them to `part2-cases.jsonl` from boba's drafts.
4. **Stored cases keep only what's used:** evidence, change, and `line` or `oldLine`. Drop severity, message, and the repeated filename, rule and id.
5. **"Snippet-only" goes:** it doesn't fit a whole-PR message. Its replacement (e.g. with vs without the PR description) is open for the user.
Sizes on the motivating PR: 44 files, 118 KB of patches; the non-test JS/TS part is 30 files, 72 KB (about 20k tokens), fine for the eval.
**Not in this task:** the product's prompt (S7-T1, S7-T3). Whether "Ask Claude" also points at lines only and sends whole PRs is the user's decision; 72 KB is over its planned 30 KB limit.

## S7.2-T20. R012, R013 and R016 point at the use, not the import (boba; tests kimchi); decided by the user, 2026-12-24 — **merged (#238, 2026-12-24)**
These rules give one finding per file at the first matching added line, which was usually the import (`import bcrypt from "bcrypt"`), so a reader (and Claude, in Part 2 case #17) never saw `bcrypt.hash(password, 10)`. They now point at the first matching line that isn't an import, re-export or `require` line (single-line or spread over several lines; `IMPORT_LINE` in `lib/diff/regex/import.ts`, `lib/diff/util/first-use.ts`). If every match is an import, the finding stays on the first one, so no file loses its finding (R016's `child_process` import still catches `cp.exec(cmd)`). Finding IDs carry the line, so these IDs change where the import comes first. Side effects, accepted: a lone `name,` line (e.g. an array item) is passed over like an import line; `require(name)` with an unquoted name counts as a use. R015 shares the code; its patterns never match an import.
- **Follow-up: type-only imports are ignored (user, 2026-12-24; #239):** `import type { ChildProcess } from 'child_process'` and type-only re-exports aren't findings for R012, R013 or R016 at all, not even as a file's fallback; a multi-line `import type {` is skipped up to its `}`, while the added lines run on without a gap. `export type` counts only before `{` or `*`, so type aliases (`export type Algo = 'md5'`) are scanned as before. `import { type A, exec }` is a normal import. **Passed review at b90bb1b, then reopened (user, 2026-12-25):** an import where every name is marked `type` (`import { type ChildProcess } from 'child_process'`) is type-only too and ignored; an import mixing types and values still counts. **Merged (#239, 2026-12-25).**

## S7.2-T21. CI skips the image build and the Terraform checks on design-only PRs (boba prepares, the user pushes); asked by the user, 2026-12-24 — **merged (#241, #242, 2026-12-25)**
A PR that changes only files under `design/` doesn't need the `images` or `terraform` jobs in `ci.yml`.
- Add a small first job that lists the PR's changed files (`git diff --name-only` against the base, so no third-party action) and outputs whether every one is under `design/`. `images` and `terraform` get `needs:` on it and an `if:` that skips them when it's design-only.
- Skip at job level, not with `paths-ignore` on the workflow: a skipped job passes a required check, while a workflow that never starts leaves required checks waiting forever.
- `checks` still runs on every PR. Pushes to `main` (`deploy.yml`, which calls this workflow) and any PR touching anything outside `design/` run everything as today.
- The App can't push under `.github/workflows/`: boba prepares the branch and hands it to the user, who commits and pushes it (as with #206).
- **Prepared (boba, 2026-12-25), committed locally as 9f00510, waiting for the user's push:** a `changes` job (PRs only, fetch-depth 2) runs `git diff --name-only HEAD^1 HEAD` on the PR's merge commit and outputs `design-only=true` only when there is at least one file and every file is under `design/`. `images` skips on it; `terraform` runs on `!cancelled() && design-only != 'true'`, so it still runs when `deploy.yml` calls `ci.yml` (where `changes` is skipped). On other PRs, `terraform` waits for `changes` first (about 10–20 s).
- **In review: #241 (2026-12-25).** banh-mi asked for two fixes, which the user pushes again: `--no-renames` on the diff, so a file moved into `design/` doesn't count as design-only; and `!cancelled()` on `images` too, so a failed `changes` job can't silently skip the image build.
- **Passes review (banh-mi, 6eebce9, 2026-12-25):** a local commit for the user to push; merge only after 6eebce9 is on the branch.
- **Merged (#241, 1db57f9, 2026-12-25) without 6eebce9.** Follow-up: boba puts 6eebce9 on a new branch from `release-0.7.2`, and the user pushes it and opens the PR. Until then a PR that only moves a file into `design/` skips `images` and `terraform`, and a failed `changes` job skips `images` silently.
- **Follow-up merged (#242, 2026-12-25)**, the same lines as 6eebce9; the old `release-0.7.2-s7.2-t21` branch can be deleted by the user.
**Acceptance:** on a design-only PR, `images` and `terraform` show as skipped and the PR can merge; a PR touching `design/` and anything else runs both; `deploy.yml` is unchanged in behaviour.

## S7.2-T22. New rule R019: hard-coded OAuth `state` or `nonce` (boba; tests kimchi); asked by the user, 2026-12-25 — **in review: #243**
**Why:** found through Part 2 case #21: an added line built the login URL with fixed values, `` `${getAPIURL()}/users/login/?client_id=${oidClientID}&state=fj8o3n7bdy1op5&nonce=13sfaed52le09&redirect_uri=${redirectURL}` ``. A fixed `state` removes OAuth's login-CSRF protection and a fixed `nonce` removes OpenID Connect's replay protection. Neither the label nor Claude caught it. **ID:** R019, since R017 is retired and IDs are never reused.
- **Flag** an added JS/TS line with `state=` or `nonce=` followed by a literal value (letters, digits, `-`, `_`; not `${…}`, not a variable), **only when the same line also has** `client_id=`, `redirect_uri=` or `response_type=`. Without that condition `?state=open` (GitHub's issues API) and UI `state=` values would be flagged.
- One finding per file, at the first matching line, like R012, R013 and R016.
- **Severity: medium (user, 2026-12-25).** OWASP calls a fixed `state` or `nonce` a CSRF flaw but leaves severity to the case; a comparable advisory (OAuth client without a `state` check) is rated moderate. It lets an attacker log a victim into the attacker's account, but isn't a direct bypass like a removed check (High).
- Add R019 everywhere rules are listed (rule table, risk scoring, Part 2 areas if it's added there).
- **Known limitations** (mochi adds to KNOWN-LIMITATIONS.md at merge): `state` or `nonce` set in an object (`{ state: 'abc', client_id }`), a URL built over several lines, and a literal generated elsewhere at build time aren't caught.
**Tests (kimchi):** the case's line → flagged; `state=${crypto.randomUUID()}` → not flagged; `?state=open&per_page=100` → not flagged; `nonce=abc` with `response_type=code` → flagged; one finding per file with two matching lines. A rule-eval case too.
**PR description:** don't name the outside repo or its PR (AGENTS.md).
- **Code passes review (banh-mi, edbb87d, 2026-12-25)**, with R019 to be added to `docs/architecture.svg`'s code-rule list; kimchi's tests next. Extra known limitations for mochi at merge: `&amp;state=` in HTML-escaped strings, and a `URLSearchParams` string without `?` or `&` before `state`. R019 isn't in Part 2's sent rules (`SENT_RULES`, `areas.ts`); whether to add it is the user's call.

## S7.2-T23. Six new JS/TS rules from the OWASP Top 10 gaps (boba, one PR per rule, in order; tests kimchi); asked by the user, 2026-12-25
**Why:** comparing our rules with the OWASP Top 10:2025 showed gaps that a line-based JS/TS rule can fill. Each follows R019's pattern: a narrow match on an added line, plus a context condition where needed to keep false positives down; one finding per file through `firstUse` unless noted. **Severities are proposed, waiting for the user.** IDs continue after R019; retired IDs are never reused.
| ID | Rule | OWASP | Proposed severity |
|----|------|-------|-------------------|
| R020 | SQL built from strings: a template literal with `${…}` or `+` concatenation inside a call to `query(`, `execute(`, `raw(`, `$queryRawUnsafe(` or similar, where the string starts with a SQL keyword (`SELECT`, `INSERT`, `UPDATE`, `DELETE`). Tagged templates (`sql\`…\``, `Prisma.sql`) and placeholders (`?`, `$1`) aren't flagged | A05 Injection, CWE-89 | high |
| R021 | TLS verification off: `rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED` set to `'0'`, `strictSSL: false`, `insecure: true` on an HTTPS agent | A04, CWE-295 | high |
| R022 | JWT not verified: `jwt.decode(` (jsonwebtoken) on a line or file with no `verify(`; `algorithms` containing `'none'`; `ignoreExpiration: true` | A07, CWE-347 | high |
| R023 | `Math.random()` for something secret: on a line whose name or key says token, secret, nonce, password, otp, salt, key, session or id-for-auth | A04, CWE-338 | medium |
| R024 | Fail-open around auth: in a file that matches R002's check patterns, a `catch` block that returns `true`, calls `next()` or is empty | A10, CWE-636 | high |
| R025 | Open CORS with credentials: `origin: '*'` or `origin: true` with `credentials: true` (same line or same `cors(` call in the hunk); `Access-Control-Allow-Origin` set from the request's `Origin` header | A01, CWE-942 | medium |
- Order: R020, R021, R022, R024, R023, R025 (most useful first). Each PR adds its rule everywhere rules are listed (rule table, CodeAnalysis, aggregator, `docs/architecture.svg`), with hand checks like #243's.
- Not sent to AI (Part 2 / "Ask Claude") unless the user decides otherwise.
- Every PR description: no outside repos. mochi adds RULES.md (with its OWASP and CWE columns) and KNOWN-LIMITATIONS at each merge.
**Tests (kimchi), per rule:** flagged and not-flagged lines from the table (e.g. R020: `` query(`SELECT * FROM t WHERE id = ${id}`) `` flagged, `` sql`SELECT … ${id}` `` and `query('SELECT … WHERE id = ?', [id])` not; R023: `const token = Math.random().toString(36)` flagged, `const jitter = Math.random() * 100` not), one finding per file, and a rule-eval case.

## S7.2-T12. Remove the unused `tailwind.config.ts` (boba, XS); added by the user, 2026-12-24 — **merged (#222, 2026-12-24)**
Tailwind 4 is configured in `app/globals.css` (`@import "tailwindcss"`, `@theme`) and reads no JS config without `@config`; the file is an empty Tailwind 3 leftover. Remove it and its `.dockerignore` line. No change to the site; `npm run build` and `npm run check` pass.

## Also in v0.7.2 (user, 2026-12-22)
- **S7-T39** (R001 and R002 gaps): merged (#185).
- **D23, then S7-T40** ("Summary" sub-heading in Blast radius; briefs in `DESIGN-TASKS.md` and `SPRINT7-TASKS.md`): galbi designs D23 now; takoyaki builds S7-T40 after D23 merges.
