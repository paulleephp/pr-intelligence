# Design Decisions

Why PR Intelligence works the way it does. This is the decision log: every decision, shipped or planned, with the date it was made. Planned ones name their task in `planning/`. Known gaps are in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).

## Core logic

- **JavaScript and TypeScript only (2026-11-22; widened to all findings 2026-12-11).** Findings come only from JS/TS files (`.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`). Covering every language isn't realistic, so the rules are written for JS/TS and nothing else. The earlier basic layer of checks for config, `.env`, YAML, shell, migrations, dependency manifests, CI and infrastructure files was removed: a committed `.env` is for human review, not this tool.
- **Other changed files are listed, not judged (2026-12-11).** Changed files that aren't JS/TS source, such as config, `.env`, migrations, dependency manifests, CI workflows, infrastructure and scripts, go on a "files to review" list with their kind and no severity. A JS/TS file appears there only as config (e.g. `next.config.js`) or a migration. The page shows it as "Files to look at", above Changed files, in neutral colours because these aren't findings (S7-T24, 2026-12-16).
- **Diffs come from the Git patch** GitHub returns for each changed file. Repository source is never downloaded.
- **Not scanned is never clean.** Binary files, files without a diff and files that aren't JS/TS are listed as "Not scanned" with the reason, never counted as "None".
- **Deterministic, no AI in detection or severity.** Every finding and severity comes from an explicit rule, so results are reproducible.
- **Severity, not scores.** Each rule has a fixed severity (low, medium, high or critical). A file's severity, and the PR's, is the highest among its findings. A numeric risk score and confidence were tried and removed as arbitrary.
- **PR state:** `open`, `closed` or `merged`. GitHub reports merged PRs as `closed` plus a `merged` flag; the app shows them as merged.
- **Blast radius isn't risk.** It measures how widely a PR spreads, from the changed-file list only (no extra GitHub requests): the number of files (1–10, 11–30, 31+) and of top-level modules (1, 2–3, 4+), and the PR gets the higher level. Lockfiles, snapshots, assets, binaries, files with no diff and 0/0 lines, and unchanged files don't count. Modules are the first folder, or the first two under `src`, `lib`, `app`, `packages`, `apps`, `libs`, `services`, `modules`, ignoring tests, fixtures, Markdown and a top-level `docs/`. The test-to-code ratio (JS/TS only) is a separate signal and doesn't raise the level.
- **No impact analysis.** The app doesn't look for other files affected by a PR or suggest tests outside it. GitHub code search allows about 10 searches per minute, and downloading or cloning the repository doesn't fit a small server.

## Rules

Each rule, what it flags and its history: [RULES.md](RULES.md).

- **Flag only what a diff can judge.** A navigation write is flagged only when its value isn't a plain relative or `http(s)` string, because a `javascript:` URL can run script in the visitor's browser. HTTP calls aren't flagged: whether a call is guarded can't be told from a diff.
- **Rule scoring (E1, 2026-12-18).** A labelled set of 50 PR diffs (13 with no expected finding) and `npm run rule-eval` print each rule's precision and recall; results are saved under `scripts/rule-eval/results/` before and after each rule change. Labels are written from the diff before any run and follow product scope: non-JS/TS files expect no finding. Known, accepted false alarms (a Supabase anon key, `sessionStorage.ts`) are still labelled as no finding, so precision shows what they cost. A permission check that's changed but not removed counts as R002, as RULES.md says. An auth file is code that handles sign-in, sessions or permissions (hooks, services, middleware, auth route groups); UI that only calls it, such as a logout button, isn't (user, 2026-12-18).
- **Weak signals get lower severity (2026-12-12).** Checks that only look at a file's path are low, and password hashing is medium because it fires on any hashing call.
- **Size is measured two ways (S7-T26, 2026-12-12; shipped 2026-12-17).** Lines changed across the PR drive review risk, because review quality drops as size grows (SmartBear/Cisco study, Google's engineering practices), so a large PR gets a finding. One large file drives blast radius: it often means a module does too much, invites merge conflicts and overloads the reviewer. Tests, fixtures, mocks, locale files, config files, Storybook stories, lockfiles and formatting-only changes don't count.

## Visual elements

- **Severity display:** critical is its own level in bright red; high is orange, medium yellow, low sky, none grey. "None" means scanned with no findings; files that weren't scanned appear only in a separate "Not scanned" note.
- **Affected Areas:** changed files grouped by area (Auth, Tests, Security) from the path rules. A file can appear in more than one area. Its badge in an area shows the highest severity among that area's findings, not the file's overall severity. (Database and Configuration went with their rules on 2026-12-11.)
- **Blast radius uses neutral badges,** not severity colors, because it isn't risk. The largest file (S7-T26, shipped 2026-12-17) uses the same level words, Contained, Moderate and Wide, rather than low, medium and high, so all three measures share one scale and none reads like a severity (user, 2026-12-15).
- **Long paths are cut from the start, keeping the file name (user, 2026-12-18).** When a path doesn't fit, it reads "…auth/session.ts", not "src/auth/session…": the first folders from the project root rarely say anything useful. This applies to every path that gets cut short (Affected areas rows, Modules chips and the rest); Changed files' `PathCell` already works this way.

## API and limits

- **Two routes for the page:** `GET /api/pr?url=<PR URL>` returns PR metadata and the repository's details (name, link, stars, forks, description, website, topics and latest release; S7-T8, 2026-12-17) and `GET /api/pr/analysis?url=<PR URL>` returns changed files, summary, findings and the files to review. Errors return `{ error }` with 400, 401, 403, 404, 405, 429 or 500; other methods get a 405 and unknown paths a 404, both as JSON. `GET /health` returns `{ status, release }` for deploys and never calls GitHub.
- **Guarded requests from the page:** every request goes through one client with an endpoint allowlist, a 20-second timeout, cancellation when the visitor leaves, a JSON content-type check and Zod validation of the response before the UI uses it. A new submit is ignored while an analysis runs and for 3 seconds after.
- **Limit per visitor (2026-12-04):** GitHub's request limit is shared by everyone using the app, so each visitor can run 5 analyses per minute (10 API requests); over it, a 429 with `Retry-After` and no GitHub request. Counts are kept in memory only, and addresses are never stored or logged.
- **Repository details never block the PR (S7-T8, 2026-12-17):** they cost two more GitHub requests (three per `/api/pr`). If either fails, the PR still loads with the name and link from the PR; stars and forks are then unknown, not 0. A website is shown only if it's an `http(s)` URL.
- **A CDN in front of the site (S7-T36, 2026-12-17):** it absorbs request floods, caches the static files and blocks bursts on `/api/` before they reach the server, which only accepts traffic from the CDN. The per-visitor limit still counts each visitor's real address, which the CDN passes on and the server trusts only from the CDN's ranges.
- **No PRs over 300 changed files (2026-12-04):** they're refused before any files are fetched, because every 100 files cost another GitHub request. There's no partial analysis, so a report always covers the whole PR.
- **Deploy as code (2026-12-20, S7.1-T1):** the server runs two Docker images with Docker Compose, built in CI and tagged by commit, instead of a hand-run setup and release script. The CDN settings are Terraform code and the host setup is an Ansible playbook. A deploy only says which commit's images to run, and a rollback runs an older one.

## Planned features

- **Better information, not a rival AI reviewer (2026-12-12).** Full AI reviewers such as Bugbot and Greptile see the whole codebase and will review better than a diff-only check. The app's job is to give reviewers better information; the likely use of AI is to hand our deterministic findings to those tools as context. The S7-T16 due diligence tests this against them before any AI work is built.

- **AI assessment with the user's own Claude key (2026-12-06; on hold until the S7-T16 due diligence shows it's worth it; moved to Sprint 8 on 2026-12-18).** Claude only. Only findings a rule can locate but not judge (R002, R012, R013, R015, R016) are sent, as flagged JS/TS lines with context, from public repositories, at most 10 KB per request (30 KB to copy or download). Secrets, and any hunk the secret detectors match, are never sent. The key goes from the browser straight to Anthropic, never to our server, and is never stored. The AI adds a verdict next to a finding and never changes its severity. The UI never calls it "bring your own key".
- **Usage metrics (2026-12-09; after S7-T21):** stored in SQLite on our own server, with a privacy page that ships with them or before. Details in `planning/METRICS-AND-PRIVACY.md`.
