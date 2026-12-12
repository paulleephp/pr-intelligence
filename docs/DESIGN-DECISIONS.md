# Design Decisions

Why PR Intelligence works the way it does. This is the decision log: every decision, shipped or planned, with the date it was made. Planned ones name their task in `planning/`. Known gaps are in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md).

## Core logic

- **JavaScript and TypeScript only (2026-11-22; widened to all findings 2026-12-11).** Findings come only from JS/TS files (`.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`). Covering every language isn't realistic, so the rules are written for JS/TS and nothing else. The earlier basic layer of checks for config, `.env`, YAML, shell, migrations, dependency manifests, CI and infrastructure files was removed: a committed `.env` is for human review, not this tool.
- **Other changed files are listed, not judged (2026-12-11).** Changed files that aren't JS/TS source, such as config, `.env`, migrations, dependency manifests, CI workflows, infrastructure and scripts, go on a "files to review" list with their kind and no severity. A JS/TS file appears there only as config (e.g. `next.config.js`) or a migration. (The list is in the API now; showing it on the page is planned, S7-T24.)
- **Diffs come from the Git patch** GitHub returns for each changed file. Repository source is never downloaded.
- **Not scanned is never clean.** Binary files, files without a diff and files that aren't JS/TS are listed as "Not scanned" with the reason, never counted as "None".
- **Deterministic, no AI in detection or severity.** Every finding and severity comes from an explicit rule, so results are reproducible.
- **Severity, not scores.** Each rule has a fixed severity (low, medium, high or critical). A file's severity, and the PR's, is the highest among its findings. A numeric risk score and confidence were tried and removed as arbitrary.
- **PR state:** `open`, `closed` or `merged`. GitHub reports merged PRs as `closed` plus a `merged` flag; the app shows them as merged.
- **Blast radius isn't risk.** It measures how widely a PR spreads, from the changed-file list only (no extra GitHub requests): the number of files (1–10, 11–30, 31+) and of top-level modules (1, 2–3, 4+), and the PR gets the higher level. Lockfiles, snapshots, assets, binaries, files with no diff and 0/0 lines, and unchanged files don't count. Modules are the first folder, or the first two under `src`, `lib`, `app`, `packages`, `apps`, `libs`, `services`, `modules`, ignoring tests, fixtures, Markdown and a top-level `docs/`. The test-to-code ratio (JS/TS only) is a separate signal and doesn't raise the level.
- **No impact analysis.** The app doesn't look for other files affected by a PR or suggest tests outside it. GitHub code search allows about 10 searches per minute, and downloading or cloning the repository doesn't fit a small server.

## Rules

- **Rules in use:** R001 auth path, R002 auth check removed, R007 secrets, R010 test files removed, R012 crypto algorithm, R013 password hashing, R014 security path, R015 unsafe navigation, R016 dangerous code execution or DOM sink. Each rule is described in [RULES.md](RULES.md).
- **Retired IDs are never reused:** R006 (CI/CD) and R011 (infrastructure) went on 2026-12-03 to keep the focus on JS/TS; R017 (exported signature changed) was dropped before release, because TypeScript's type check already catches broken callers; R003 and R004 (migrations), R005 (dependencies), R009 (production configuration) and R018 (script permission change) went on 2026-12-11 with the JS/TS-only change.
- **Path rules (R001, R010, R014) apply to JS/TS files only (2026-12-11).** A non-JS/TS file in an `auth/` or `security/` folder goes on the files-to-review list instead.
- **R007 checks quoted values in JS/TS files only (2026-12-11),** including the known token formats (`ghp_`, `AKIA`, `sk_live_`, private key headers, JWT). A name is flagged only when it's assigned a literal value, not when it merely contains a keyword.
- **R015** flags only writes to `window.location` (assignment, `.href =`, `.assign()`, `.replace()`) whose value isn't a plain relative or `http(s)` string literal, because a `javascript:` URL can run script in the user's browser. `fetch` and other HTTP calls aren't flagged: whether a call is guarded can't be told from a diff. Code-execution sinks such as `eval()` are R016.
- **Planned (S7-T25, 2026-12-12):** R013 high → medium (it fires on any hashing call), R001 medium → low and R014 high → low (path-only signals). That leaves 1 critical, 4 high, 2 medium and 2 low.
- **Planned (S7-T26, 2026-12-12): size.** PR-level line counts drive review risk; a single large file drives blast radius. R008 becomes a review-size finding for the whole PR (100–199 lines low, 200–400 medium, over 400 high; review quality drops with size, per the SmartBear/Cisco study and Google's engineering practices). Blast radius gets a third measure, the largest file (up to 100 lines low, 101–400 medium, over 400 high). Both count JS/TS lines only, leaving out tests, fixtures, mocks, locale files, config files, Storybook stories, lockfiles and formatting-only changes.

## Visual elements

- **Severity display:** critical is its own level in bright red; high is orange, medium yellow, low sky, none grey. "None" means scanned with no findings; files that weren't scanned appear only in a separate "Not scanned" note.
- **Affected Areas:** changed files grouped by area (Auth, Tests, Security) from the path rules. A file can appear in more than one area. Its badge in an area shows the highest severity among that area's findings, not the file's overall severity. (Database and Configuration went with their rules on 2026-12-11.)
- **Blast radius uses neutral badges,** not severity colors, because it isn't risk.

## API and limits

- **Two routes for the page:** `GET /api/pr?url=<PR URL>` returns PR metadata and `GET /api/pr/analysis?url=<PR URL>` returns changed files, summary, findings and the files to review. Errors return `{ error }` with 400, 401, 403, 404, 405, 429 or 500; other methods get a 405 and unknown paths a 404, both as JSON. `GET /health` returns `{ status, release }` for deploys and never calls GitHub.
- **Guarded requests from the page:** every request goes through one client with an endpoint allowlist, a 20-second timeout, cancellation when the visitor leaves, a JSON content-type check and Zod validation of the response before the UI uses it. A new submit is ignored while an analysis runs and for 3 seconds after.
- **Limit per visitor (2026-12-04):** GitHub's request limit is shared by everyone using the app, so each visitor can run 5 analyses per minute (10 API requests); over it, a 429 with `Retry-After` and no GitHub request. Counts are kept in memory only, and addresses are never stored or logged.
- **No PRs over 300 changed files (2026-12-04):** they're refused before any files are fetched, because every 100 files cost another GitHub request. There's no partial analysis, so a report always covers the whole PR.
- **Planned (S7-T20, 2026-12-09): an overall GitHub budget.** Before the token's hourly quota runs out, requests get a "busy, try again in N minutes" 429 instead of an error about the token.

## Hosting and security

- **Our own small server (2026-12-02, live 2026-12-03).** One VPS (1 GB RAM, 1 CPU, chosen for cost) instead of Vercel. GitHub Actions runs the checks and builds; the server only runs the result, with no access log. Deploys run only on merge to `main`.
- **Static pages and a small API server (2026-12-04).** The pages are built once and served as files by Caddy, which passes API requests to a Hono server. Next.js is only the build tool, so its server isn't exposed to the internet (a move to Vite is planned, S7-T15). Caddy lets only GET and HEAD through.
- **HTTPS on `prrev.you`,** with Caddy and Let's Encrypt.
- **Secrets stay out of the public repo:** the server address, keys and tokens live in GitHub secrets and on the server. The GitHub token is fine-grained and read-only for public repositories, so the public site can't read private PRs.
- **Planned (S7-T19, 2026-12-09): security headers** on every response (no framing, `nosniff`, a referrer policy, no camera, microphone or location), then a full Content-Security-Policy once the Vite build removes inline scripts (S7-T14).

## Planned features

- **Better information, not a rival AI reviewer (2026-12-12).** Full AI reviewers such as Bugbot and Greptile see the whole codebase and will review better than a diff-only check. The app's job is to give reviewers better information; the likely use of AI is to hand our deterministic findings to those tools as context. The S7-T16 due diligence tests this against them before any AI work is built.

- **AI assessment with the user's own Claude key (2026-12-06; on hold until the S7-T16 due diligence shows it's worth it).** Claude only. Only findings a rule can locate but not judge (R002, R012, R013, R015, R016) are sent, as flagged JS/TS lines with context, from public repositories, at most 10 KB per request (30 KB to copy or download). Secrets, and any hunk the secret detectors match, are never sent. The key goes from the browser straight to Anthropic, never to our server, and is never stored. The AI adds a verdict next to a finding and never changes its severity. The UI never calls it "bring your own key".
- **Usage metrics (2026-12-09; after S7-T21):** stored in SQLite on our own server, with a privacy page that ships with them or before. Details in `planning/METRICS-AND-PRIVACY.md`.
