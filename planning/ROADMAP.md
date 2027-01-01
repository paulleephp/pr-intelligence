# Roadmap

Sprint progress and plans. Specs and task briefs for each sprint live next to this file (`SPRINT<n>.md`, `SPRINT<n>-TASKS.md`). The project's README describes what the app does today; this file describes how it got there and what's next.

## Sprints

**Numbering (user, 2026-12-20):** releases are semver tags, and each release has its own branch, `release-<version>`.
- **v0.7.0:** Sprint 7 + 7.1, live 2026-12-20 (`159bfda`, also tagged `release-2026-12-20-4`).
- **v0.7.1:** the `sprint-7.2` content (#191) plus version tags (#195). Live 2026-12-21 (`ef13d82`); the rollback test passed (Rollback to v0.7.0, then deploy forward).
- **v0.7.2:** the rest of Sprint 7.2, including the Vite frontend (S7-T15). Live 2026-12-26 (`5accd57`, #255). The first deploy (`2418ced`, #251) went live untagged: `package.json` still said 0.7.1 (fixed in #252), and the edge kept the old home page because a purge by URL didn't reach cached pages (card 296, fixed in #253 with `PURGE` in the page rule and a check after each purge).
- **v0.7.3:** the switch to pnpm (S7.3-T2) and the CI version check (S7.3-T3; `SPRINT7.3.md`, deleted 2026-12-28: `git show 8214b3b:planning/SPRINT7.3.md`). Live 2026-12-26 (`99131d7`, #258), tagged `v0.7.3`. The check's workflow commit missed #259 and reached `release-0.8.0` through #261, so it runs from the v0.8 release on.
- **v0.7.4:** cut from `staging` (v0.7.3 plus #270) on 2026-12-27 (first named release-0.8.4; renamed by the user, 2026-12-27), on `release-0.7.4`: #270, #271 (e2e Ctrl+C) and S7.4-T1 (Files by type in the shorter results column; `SPRINT7.4.md`, deleted 2026-12-28: `git show 8214b3b:planning/SPRINT7.4.md`). Merged to `main` 2026-12-28 (#275).
- **v0.8.0:** Ask Claude (no API key, opens claude.ai with the prompt), its general review when no line can be sent, "Download prompt", review size as a tile instead of a risk (R04 retired), R03 token formats only, one definition of test/fixture/config files, and the code smell fixes A–E, G, H. Live 2027-01-01 (`7172e7a`, #316), tagged `v0.8.0`. `staging` got it as one squashed commit (#315, by accident); the per-PR history stays on `release-0.8.0`, so keep that branch.
- **v0.8.1 (next):** on `release-0.8.1` (`main` at v0.8.0, 2027-01-01): Ask Claude always visible, disabled when nothing can be sent (S8-C31, design #314), code smells F and I (S8-C29, S8-C30), the README Ask Claude screenshot (S8-R2), e2e pointed at fixture #18.
- **Later in v0.8.x:** saved demo AI results (S8-A1, S8-A2; user, 2026-12-29: after v0.8.0 ships).

The Sprint 8 and 9 drafts take the next version numbers when they're scheduled. (From 2026-12-19 to 2026-12-20, sprints after 7 were numbered 7.1, 7.2, 7.3.)

| Sprint | Focus | Status |
|--------|-------|--------|
| **1** | Foundation: Next.js app, repo structure, Octokit integration | Done |
| **2** | Diff parser, file categorization, change statistics, detection rules R001–R016, severity labels, summary/table/risk UI | Done |
| **3** | Cleanup: changed-file pagination, Zod validation, R015 narrowed to unsafe `window.location` navigation, R005 regression tests, Affected Areas section | Done |
| **4** | Blast-radius metrics (file count, directory spread, test-to-code ratio); R018 script permission change; line numbers and IDs on findings; R001/R014/R011 path matching | Done and released 2026-11-25 (`SPRINT4.md`) |
| **5** | Polish: R007 secret detection false alarms and slowdowns, app subtitle, screenshots, Pages site, phone layout; CI and deploy to our own server | Done and released 2026-12-03, the first deploy to `prrev.you` (`release-2026-12-03-1`). P15 (user's regex refactor) moved to the iteration after Sprint 6 (`POLISH-TASKS.md`) |
| **6** | Design: the approved prototype applied to the app (palette, fonts, logo, favicon), with room for polish, and a limit on requests per visitor | Done and released 2026-12-06 (`release-2026-12-06-3`): the design, the landing page, files by type, the per-visitor and 300-file limits, and the Hono API server with static pages |
| **7** | Results page in reading order, the gap-free grid, repository info, rule fixes, the Vite frontend and the CSP. The AI assessment it was planned for moved to Sprint 8 (user, 2026-12-18) | Released 2026-12-20 together with 7.1 (`release-2026-12-20-4`). Unfinished tasks keep their S7 IDs and continue on `sprint-7.2` (status on the Fizzy board) |
| **7.1** | Deploy as code: Docker Compose on the server instead of systemd and the hand-run setup, an Ansible playbook for the host, and the CDN settings in Terraform (S7.1-T1). Top priority (user, 2026-12-19) | Released 2026-12-20 (`release-2026-12-20-4`). S7.1-T2 (removing the old deploy scripts) is due 2026-12-27 |
| **7.2** | Faster page loads: the HTML pages cached at the CDN's edge, cleared on every deploy (S7.2-T1) | v0.7.1 released 2026-12-21 (part of it, with version tags). The rest is v0.7.2, released 2026-12-26 |
| **7.3** | `staging` kept in step with `main` after each release (S7.3-T1) | Done (v0.7.3) |
| **8** | Optional "Ask Claude": open Claude with a prompt of the flagged JS/TS findings, no API key (reshaped 2026-12-22) (moved from Sprint 7; go from the user, 2026-12-22), then saved AI results (draft) | Draft (`SPRINT8.md`; AI briefs in `SPRINT7.md`, `SPRINT7-TASKS.md`) |
| **9** | Release readiness: LLM response validation, docs, demos of failure cases, v1.0.0 (draft, not scoped) | Draft (`SPRINT9.md`) |
| Later | See "Later" below | Unscheduled |

## Delivered

**Sprint 2: analysis engine**
- Diff parser for unified Git diffs
- File categorization using labels with fallback categories
- Change statistics (line counts, files added/removed/modified)
- Sensitive file detection via path patterns and rules
- Rule-based severity: each rule has a fixed severity, and the highest severity found is the overall PR label (no numeric score)

**Sprint 2: frontend**
- PR summary: file count, severity distribution
- Changed files table: type, status, color-coded severity
- Risk indicator: critical/high/medium/low groupings
- Severity file counts and aggregate statistics

**Sprint 3: cleanup and additions**
- Changed files fetched across all pages (up to GitHub's 3,000-file limit)
- Hand-written response guards replaced with Zod schemas (`lib/schemas/`)
- R015 narrowed to unsafe `window.location` navigation, raised to high
- R005 regression tests for non-manifest JSON files
- Affected Areas section: changed files grouped by area, with each file's severity in that area

**Sprint 4: blast radius and rules**
- Blast-radius card: file count (excluding lockfiles, snapshots, assets and content-free files), directory spread across top-level modules, and a separate test-to-code signal, from the changed-file list with no extra GitHub requests
- Line numbers and stable IDs on findings (the basis for Sprint 7's AI verdicts)
- R018: a script whose only change is likely a permission change (e.g. `chmod +x`)
- R001/R014 keyword matching extended to camelCase names and trailing digits, `cryptography` added; R011 covers `.tfvars`, `.tf.json` and Helm charts under `charts/<name>/`
- `npm run check` (Biome lint, formatting and import order) with the codebase formatted to pass it; rule tests for R001, R011, R012, R014 and R018
- Dropped: R017 (exported signature changed), since TypeScript's type check already catches broken callers

## Planned

**Sprint 5: polish** (`POLISH-TASKS.md`)
- R007 (secrets): only keyword names assigned a literal are flagged (P1, done); narrower `ssh` keyword (P2); only the first 300 characters of a line are scanned, plus a JWT value rule (P5); named rules check the value (P6); Go `name type =` form dropped (P8); camelCase names matched (P9); remaining `ssh_key` false alarms (P10); YAML `{{ … }}` placeholders skipped (P11); the secret patterns commented, numbered and split by topic (P7)
- Every other non-trivial regex commented and numbered (P14), for the user's regex deep dive and readability refactor (P15)
- App subtitle no longer claims AI or test suggestions (P3, done); new screenshots (P4)
- GitHub Pages site, served from main `/docs` (hotfixes #36, #37, #39); removed in Sprint 6, since `prrev.you` is live
- R006 (CI/CD) and R011 (infrastructure) removed, to focus on JS/TS; secrets are still scanned in those files (P19)
- CI on every PR (P17, moved from Sprint 7) and deploy on merge to `main` (P18). First deploy once the P and D tasks are merged (P15 excepted); a second after P15

**Sprint 6: design**
- The merged prototype in `design/` (D1, D1b, D1c) applied to the app: U7 (palette) and U8 (logo and favicon), plus the fonts. No new features
- Polish found while comparing the app with the prototype
- A limit on API requests per visitor (S6-T12)
- Links to a PR's subpages accepted, such as `/changes` and `/commits` (S6-T14)
- The Next.js server replaced by static pages and a small Hono API server (S6-T17)
- Files by type in the results: files and lines for frontend, backend, tests, docs and config (S6-T16)
- GitHub Pages site removed
- First part released 2026-12-04 (#96, #97): the new look, the logo and the limit per visitor. The rest is released as soon as it's done (user, 2026-12-04)

**After the Sprint 6 deploy**
- Regression tests for the built app and a staging site (plans in `private/`)
- Usage metrics with PR links and repository names, without IP addresses or tracking services; privacy and terms pages (`METRICS-AND-PRIVACY.md`)

**Sprint 7** (`SPRINT7.md`)
- **First (user, 2026-12-05, higher priority than the rest):** after submit, scroll to the results on phones, hide the input, and offer "Analyze another PR" when the analysis is complete (D13, then S7-T6)
- **Then (user, 2026-12-05, prioritized):** a question-mark tooltip next to the "Blast radius" heading that explains it, on hover, focus or tap (D15, then S7-T7)
- **Then (user, 2026-12-05, second prioritized task):** the results page in reading order: summary (now with the project and the created date; blast radius as a level only), then project info (stars, forks, description, website, topics, latest release), Risk indicators, Line changes, Files by severity, Files by type, Blast radius with Affected areas, Changed files (D16, S7-T8, S7-T9; the tooltip follows the new layout)
- **Done (2026-12-23, #214 and #219):** the frontend without Next.js, built with Vite (S7-T15; how it works: `docs/ARCHITECTURE.md`); 119 KB of JavaScript gzipped, against about 180 KB with Next. Was planned (user, 2026-12-06) as: our own prerender script, plain `<img>` with an Avatar helper, Fontsource + `fontaine`; about 49 KB less JavaScript; 3–4 agent days. The CSP (S7-T14) and the AI section (S7-T4) come after it. Lighter Zod (S7-T12) and fewer font weights (S7-T13) go alongside
- Any time: no CI run for PRs that only change docs (S7-T10; user, 2026-12-06)
- P15, moved from Sprint 6 (user, 2026-12-04): the user's regex deep dive and readability refactor. Independent of the AI work
- First: confirm HTTPS on `prrev.you` (required before users send their API key). CI moved to Sprint 5 (P17)
- **Go (user, 2026-12-22): AI assessment gives meaningful insight.** The user decided from their own check; the planned `scripts/ai-eval/` study was not run. The AI tasks resume in the order in `SPRINT7-TASKS.md`. S7-T27 and D21 ("Get an AI review") and Part 3 were dropped (user, 2026-12-26): Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste. Ask Claude goes ahead in v0.8 (Part 2 enough).
- Optional AI assessment: Claude only, with the user's own Anthropic API key. Flagged JS/TS lines for findings that need judgment (auth checks, crypto, password hashing, unsafe sinks) are sent for a verdict, public repositories only, capped at 10 KB. Only JS/TS source code is ever sent; secrets, schema, production config, CI and infrastructure files never are, for security reasons. **The key never reaches our server** (user, 2026-12-06): the browser sends the filtered payload straight to Anthropic, behind a strict Content-Security-Policy; the same payload can also be copied or downloaded (up to 30 KB) without a key. No database: nothing is cached

## Later

- **Grow the AI eval set (deferred until v0.8 is done, maybe v0.8.1; user, 2026-12-26).** Why deferred: mining takes long and the payoff is uncertain for now. Plan for when it's picked up (boba):
  - Mine about 100–150 more findings from real merged PRs with the existing fetch pipeline (about $4–5 a run). No hand-written PRs in the headline set.
  - Dev/test split: the current 34 findings become dev data. Prompt 6 was designed from cases #27 and #28, so run 4's gain is partly in-sample.
  - A separate "known traps" suite for hand-written cases (including the 4 hand-written PRs of 2026-12-26), reported apart from headline accuracy.
  - Labelling: boba labels the obvious cases blind (before seeing the model's answer). A case goes to the user when boba isn't confident, the model disagrees with the label, the truth depends on code outside the repo, or the PR's story and its code conflict. Calibrate first: boba labels the current 34 blind and compares with the user's labels. The user spot-checks about 10% of boba's labels; each record stores `labeller: boba | user`.
  - User time: about 1–1.5 h per 100 findings, instead of 4–5 h.

- **Switch from npm to pnpm (shipped: v0.7.3, S7.3-T2, 2026-12-26; user, 2026-12-24; after v0.7.2 ships, so it doesn't clash with open lockfile PRs; boba, S).** Why: six worktrees each hold about 337 MB of `node_modules` (about 2 GB); pnpm's shared store links packages, so installs are fast and small, and it's stricter about undeclared imports. The runtime stays Node (Bun was considered and declined: its gain needs Bun as the runtime). Scope: `pnpm-lock.yaml` from `pnpm import` (versions checked against the old lock) and a `packageManager` field; the Dockerfile's install step; CI with pnpm setup and `pnpm install --frozen-lockfile` (a workflow commit the user pushes); `npm ci`/`npm run` in AGENTS.md, CODER.md, TESTING.md and README (mochi); every agent reinstalls once; build, check, tests, e2e and rule-eval checked under pnpm. Open for the user at scoping: Corepack, or agents install pnpm themselves.

- **Done in Sprint 6 (S6-T17): static frontend with a small Hono API server, no Next.js server** (user, 2026-12-03; details in `private/STATIC-FRONTEND.md`).
- Cache of merged PRs' analyses, in the same SQLite database as M1 (user, 2026-12-22; `docs/DESIGN-DECISIONS.md`). Supabase is dropped for now, including the Sprint 8 draft's verdict cache
- Review workflow that runs stages in order and retries from the failed stage (`LATER-REVIEW-WORKFLOW.md`, outdated draft)
- R001/R014: match keywords inside names (`useAuth.ts`), all-caps acronyms (`SSOConfig.ts`) and `AccessControl` (see `docs/KNOWN-LIMITATIONS.md`)
- Complexity increase detection and change metrics
- UI backlog candidates for a lighter sprint: `PENDING_NEW_FEATURES.md`

## Planned decisions (not built yet)

These are also in `docs/DESIGN-DECISIONS.md` ("Planned features").

- **No LLM keys (user, 2026-12-22):** "Ask Claude" opens Claude with the prompt filled in; the visitor uses their own Claude plan. Earlier: AI assessment uses Claude only, with the user's own Anthropic API key. No other AI platforms are planned. The app has no AI key of its own. The key goes from the browser straight to Anthropic and never reaches our server (user, 2026-12-06); it's never stored, in a database, in browser storage or in logs. Without a key, the payload can be copied or downloaded.
- **AI assessment is optional and selective:** deterministic results stand on their own. Only findings where a rule can locate a change but not judge it (R002, R012, R013, R015, R016) are sent, as flagged JS/TS lines with context. Secrets, database schema, production configuration, CI workflows and infrastructure files (R007, R003, R004, R009; CI and infrastructure files aren't JS/TS) are never sent, for security reasons. The AI adds a verdict next to a finding; it never changes the rule's severity.

## Development process

Work is split into tasks for coder, tester and reviewer agents, each with acceptance criteria (see AGENTS.md).

- **Backend:** the coder builds the analysis with deterministic rule-based detection; the tester covers every detection rule and the severity aggregation with unit tests; the reviewer checks against the brief, the spec and CODER.md.
- **Frontend:** the coder builds React + Tailwind components; the tester covers rendering logic with unit and integration tests.
