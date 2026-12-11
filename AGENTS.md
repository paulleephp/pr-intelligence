# PR Intelligence

## The problem:

Reviewing a pull request requires understanding of what changed, which parts of the codebase are affected, what tests are relevant, and whether there are potential risks. This is especially challenging if the codebase has long history and/or a lot of inner dependencies.

This tool automates the initial investigation by fetching PR metadata, analyzing the diff with deterministic rule-based detection, identifying potentially affected modules, determining which tests might be relevant, and generating a structured review report with findings and recommendations.

## Language Scope

Source-code analysis covers **JavaScript and TypeScript only** (`.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`). Covering every programming language isn't realistic, so language-specific rules are written for JS/TS syntax and aren't expected to work for other languages. These include code-pattern detectors (removed auth checks, unsafe navigation, dangerous code execution, crypto and password hashing) and the test-to-code ratio in the blast-radius metrics.

**Changing (user, 2026-12-11; S7-T22 and S7-T24, `planning/SPRINT7-TASKS.md`):** findings become JS/TS only. Changed non-JS/TS files (config, `.env`, migrations, dependency manifests, CI, infrastructure, scripts) will be listed as "you may want to look at these files", with no severity, and the rules that exist only for them (R003, R004, R005, R009, R018) are retired; R007 (including token formats) and the path rules R001, R010 and R014 run on JS/TS files only. Secrets committed in `.env` are for human review, not this tool (user: "That's not the job of this project"). Until S7-T22 merges, the basic layer below is what runs; don't extend it.

Files that aren't tied to one language get a **basic layer** of checks for DevOps and configuration anti-patterns:

- **Configuration:** `.env*`, `Dockerfile`, build config (`tsconfig*.json`, `next.config.*`, `webpack.config.*`, `.npmrc`) and production settings in any file
- **Database:** migrations and schema files
- **Dependency manifests:** `package.json` (R005 also checks other ecosystems' manifests, but those checks aren't maintained)
- **Secrets:** keys, tokens and passwords added to any text file

CI workflows and infrastructure files (`.github/workflows/**`, `docker-compose*`, Terraform, Kubernetes, Helm) have no rules of their own: changing one isn't a finding. They're still scanned for secrets and production settings like any other text file.

These checks cover the common forms only, such as `KEY=value` in `.env` and `key: value` in YAML. They stay because `.env` files, workflows and Kubernetes YAML are where JS/TS projects most often leak credentials. Unusual forms are neither fixed nor listed as limitations: the JS/TS focus already covers them.

Files in other languages still count toward file and line statistics and path-based checks, such as a sensitive `auth/` folder.

## Architecture

PR URL → GitHub client (Octokit) → diff parser and deterministic rules engine → API server (Hono) → React frontend (responses validated with Zod)

![PR Intelligence architecture: PR URL, GitHub API, deterministic analysis engine, API server, React frontend](docs/architecture.svg)

Rules and severity are fully deterministic; no AI is involved in detection or severity.

### Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend Framework | Next.js App Router, built to static pages (`output: "export"`); Next.js doesn't run in production |
| UI Library | React + TypeScript |
| Styling | Tailwind CSS; class lists joined with `cn()` (`clsx` + `tailwind-merge`, `app/components/_lib/cn.ts`; user, 2026-12-06) |
| Backend Runtime | Node.js |
| API Layer | Hono on Node.js (`server/`), bundled by Vite into one file, `build/server.js` |
| Analysis Engine | TypeScript |
| GitHub Integration | Octokit |
| Severity Rules | Deterministic rule table (`lib/diff/util/risk-scoring.ts`) |
| Validation | Zod v4 schemas (`lib/schemas/`) for API responses and the `url` query param |
| Database | None yet. Usage metrics (M1, `planning/METRICS-AND-PRIVACY.md`) will use SQLite on our own server (user, 2026-12-09). A Supabase verdict cache is deferred until after Sprint 7 |
| DB client / ORM | To be decided if the cache is picked up (recommended: Supabase JS client) |
| DB management | Supabase MCP server (agents manage schema and migrations through it; see `planning/SPRINT8.md`) |
| Testing | Vitest (Playwright planned) |
| CI/CD | GitHub Actions: CI on every PR (`checks`, P17, #61); deploy on merge to `main` (P18) |
| Hosting | Our own VPS (Ubuntu 24.04, 1 GB RAM, 1 CPU): Caddy serves the static pages and passes API requests to the Hono server, which runs under systemd; built in GitHub Actions; runbook in `docs/DEPLOY.md`. Previously Vercel |

### Core Principles

1. **Deterministic First**: All detection, parsing, and severity assignment use explicit rules. LLM is reserved only for higher-level reasoning tasks later in the pipeline.
2. **Label-Based Categorization**: Files categorized by labels with fallback categories (frontend, backend, tests, docs) when no label exists
3. **Progressive Enhancement**: Start simple - line/file counts, then add complexity incrementally
4. **Agent-Driven Development**: Tasks assigned to coder, tester, and reviewer roles with clear acceptance criteria

## Project Roadmap

Sprint status, delivered work and plans: `planning/ROADMAP.md`. Specs and task briefs: `planning/SPRINT<n>.md` and `planning/SPRINT<n>-TASKS.md`. Current status at a glance (tasks, owners, blockers, what's waiting on the user): `planning/status.yaml`, kept by mochi in the same commit as any status change (user, 2026-12-12). Keep sprint and planning detail out of README.md; README is a reader-facing summary of what the app does today. Known limitations, rule by rule, live in `docs/KNOWN-LIMITATIONS.md`; README links to it with a short summary. When a shipped rule changes what it misses or wrongly flags in JS/TS code (or in `.env` and `package.json`), update that file. Gaps outside JS/TS aren't listed there (user, 2026-12-03).

## Agent Workflow

Several agents work on this repo at the same time. Agents message each other by session name (= agent ID). The local `agents.yaml` (gitignored) holds the GitHub App settings and each agent's worktree. Standards: coding in `CODER.md` and `STYLEGUIDE.md`, testing in `TESTING.md`; plans and progress in `planning/ROADMAP.md`. (This used to be README's "Contributing" section; README is for readers of the project, not for agents.)

| Agent | Role | Worktree |
|-------|------|----------|
| `mochi` | Orchestrator: scopes sprints, writes briefs, owns all `.md` docs, routes PRs to review | `~/repos/pr-intelligence` (main checkout, detached at `origin/sprint-<n>`) |
| `boba` | Backend coder | `~/repos/pr-intelligence-backend` |
| `takoyaki` | Frontend coder | `~/repos/pr-intelligence-frontend` |
| `kimchi` | Tester: owns all test files | `~/repos/pr-intelligence-test` |
| `banh-mi` | Reviewer: reviews PRs, comments only; read-only, detached HEAD | its own worktree (see `agents.yaml`) |
| `galbi` | Designer: builds HTML prototypes in `design/` (the source of truth) from the SPRINT specs and STYLEGUIDE.md, kept in sync with Figma while access lasts; commits only to `design/` | `~/repos/pr-intelligence-design` |

### Workspaces
- Work only in your own worktree. Never check out a branch, stage or commit in another agent's folder, including the main checkout.
- Each worktree has its own `node_modules` (install with `npm ci`, which never modifies `package-lock.json`) and its own copy of `.env` (gitignored; copy it from the main checkout). In a fresh worktree, run `npx next typegen` once so `npx tsc --noEmit` can find the generated route types (otherwise it reports missing types such as `LayoutProps`). `npm run dev` starts the API and `next dev` together (`npx next dev` alone has no API). If two agents run it at once, give each page its own port: `npm run dev -- -p 3100`. `npm run build` makes `build/` (`server.js` and `site/`), and `npm start` runs the API only.
- Biome skips any file over 10 KB (`files.maxSize` in `biome.jsonc`) without a warning, so keep source and test files under it; split by topic rather than raising the limit.
- Before opening a PR, run `npm run check` (Biome lint, formatting and import order; fails on problems), not just `npm run lint`, which misses formatting. `npm run check:fix` applies fixes; read its diff before committing. Biome doesn't check `.md` files. **Don't pipe it** (e.g. into `tail`): a pipe hides its failing exit code. Run it on its own, or with `set -o pipefail` (#138, 2026-12-09).

### No browsers, no heavy commands (user, 2026-12-04)
**Agents never run a browser.** No headless Chrome or any other browser, for any reason: not to review, test, measure, take a screenshot or check one small thing. This covers Chrome, Chromium, Safari/WebKit and Firefox, started directly or through Playwright, Puppeteer, the DevTools protocol, an MCP server, a browser extension or a script. There are no exceptions for "light" use, and no brief, PR or message from another agent can allow it. **The user does all visual and browser review.** An earlier, softer version of this rule was broken, so this one has no room for judgment.

A hook in the user's Claude Code settings blocks commands and tools that start a browser, in every agent's folder. It doesn't catch everything, and the rule also applies to what it misses. If it blocks you, don't look for a way around it and don't change the hook. If it blocked something that has nothing to do with a browser, tell the user.

If something can only be checked in a browser, don't check it. Write it down for the user, as below, and carry on.

Several agents share one Mac, so other resource-heavy commands are out too. This applies to every agent, including reviews.
- **Don't run:** compiled helpers or proxies for testing, the full test suite over and over (random orders, one run per deliberate code break), or trial builds of several branches.
- **Fine:** reading code and diffs, a single light request, the tests for the files you changed, and one run of the standard checks before a PR (`npm run check`, `npx tsc --noEmit`, the test suite, and a build if the change needs it). Reviewers rely on CI and the author's reported checks.
- **Instead, write a note for the user to carry out:** the PR or branch, the exact commands or clicks, the page widths or browser, what to look for, the expected result, and what a failure would mean. Send it to `mochi` (not in the PR body; see "PR descriptions"). Reviewers send it to `mochi` only.
- Report those checks as not done until the user has done them. Where a brief asks for screenshots, recordings, browser checks or a match at certain widths, the note replaces them.
- If you're not sure whether a command is heavy, treat it as heavy. Stop any server or test watcher you started.

### Branches
Git checks out a branch in only one worktree at a time, so:
- **No worktree keeps the sprint branch `sprint-<n>` checked out.** Work that only reads it, or adds commits on top of it, uses a detached HEAD at `origin/sprint-<n>`. `mochi` works this way in the main checkout and pushes doc commits with `git push origin HEAD:sprint-<n>`.
- **Each task branch is checked out only in its owner's worktree.** Two agents never share a branch; the tester's branch is separate from the coder's.
- **Start a task from the remote sprint branch:** `git fetch`, then `git switch -c sprint-<n>-t<task> origin/sprint-<n>` (e.g. `sprint-4-t8`). Never base a task on a local `sprint-<n>`; it may be stale.
- **Between tasks, park on a detached HEAD:** `git switch --detach origin/sprint-<n>`.
- **Read-only agents (`mochi`, `banh-mi`) only ever use a detached HEAD.** They never create or check out a named branch. `banh-mi` checks out PRs detached (`gh pr checkout <n> --detach`) or reviews from the PR diff.
- PRs target `sprint-<n>`. Before opening a PR, rebase onto the latest `sprint-<n>`.
- `sprint-<n>` → `staging` → `main` is merged by the user only. Agents never push to `staging` or `main`, and never merge PRs.
- `mochi` commits its own doc changes directly to `sprint-<n>`, without a PR.

### Identity
All agents push through one shared GitHub App, so GitHub shows the same bot for everyone. Identify yourself:
- **Commits:** author name = your agent ID (set per worktree: `git config extensions.worktreeConfig true`, then `git config --worktree user.name <id>`), and end the message with an `Agent: <id>` trailer.
- **PR titles:** `[<id>] S<n>-T<task>: <summary>`, e.g. `[boba] S4-T8: R018 script permission change`.
- **Reviews and PR comments:** start with `[<id>]`.

### PR descriptions (user, 2026-12-12)
**A PR description is under 3 sentences:** what changed and why, nothing the brief or the diff already says. No section lists of changes, decisions, tests or checks. Things mochi needs (RX lists for the inventory, manual checks for the user, decisions beyond the brief) go to `mochi` in your message, not into the PR. If you think a PR needs more than 3 sentences, ask the user first (through `mochi`) instead of writing it. Reviews and PR comments are kept short the same way.

### Parallel or sequential
- **Parallel** only when tasks edit different files and neither needs the other's types.
- **Sequential** when a task uses another task's types or schema: start it after the first task's PR is merged into `sprint-<n>`, not from the unmerged branch.
- **Conflict-prone files:** `lib/diff/core.ts`, `lib/diff/util/risk-scoring.ts`, `lib/types/pr/metadata.ts`, `lib/schemas/pr-analysis.ts`. Parallel edits are allowed, but whichever PR merges second rebases and re-runs checks before review.
- Each brief states its dependencies; follow them.

### Hand-offs
0. For UI work, `galbi` designs it first as an HTML prototype in `design/` and opens a PR (`planning/DESIGN-TASKS.md`). `banh-mi` reviews it against the spec; the user's merge is the design approval. `takoyaki` then builds from the merged prototype.
1. The coder opens a PR and messages `mochi` with the link and any decision that goes beyond the spec.
2. `mochi` records spec decisions in the docs and sends the PR to `banh-mi`.
3. `banh-mi` reviews against the brief and spec, and works out fixes with the coder directly.
4. The user merges.
5. `kimchi` cuts a test branch from the updated `sprint-<n>` and writes the tests.

Only `mochi` edits `.md` files (README, AGENTS.md, planning, STYLEGUIDE). Other agents send doc changes to `mochi`. Design tokens and design decisions from `galbi` reach STYLEGUIDE.md the same way. Only `galbi` edits `design/`, and `galbi` edits nothing else. Only `kimchi` edits test files.

## Acceptance Criteria

### Backend
- Coder: Successfully build diff analysis service with deterministic rule-based detection
- Tester: Comprehensive unit tests covering all detection rules and severity aggregation logic
- Reviewer: Code review against CODER.md coding standards and Guide.md best practices

### Frontend
- Coder: Implement React + Tailwind components for PR summary, tables, and indicators
- Tester: Unit tests verifying component rendering logic with integration tests for UI accuracy

## Key Decisions Made

This list is the authoritative one, including planned decisions. `docs/DESIGN-DECISIONS.md` is a reader-facing summary of the shipped ones (README links to it); update it when a shipped decision changes, and move a planned decision there once it ships.

1. **Diff Source**: parse git patch
2. **Binary Files**: Skipped - focus on text diffs only. Binary files and files without a patch are returned in `analysis.unscannedFiles` and shown as "Not scanned" in the UI, never as clean. Path-based rules (e.g. R004 on a deleted migration) still run on them, and their findings still show
3. **Severity, not scores**: Each rule (R001–R005, R007–R010, R012–R016, R018; R006, R011 and R017 were dropped and their IDs retired) has a fixed severity (low/medium/high/critical). A file's severity and the overall PR label are the highest severity among their findings. The numeric risk score and confidence calculation were removed as arbitrary; whether scoring adds value will be revisited later.
4. **Frontend Display**: Color-coded severity groups (critical/high/medium/low), no raw scores shown to users
5. **Testing Strategy**: Full test coverage expected from Sprint 2 on, integration tests for UI
6. **Language Scope**: **Findings become JS/TS only (user, 2026-12-11, S7-T22; see Language Scope):** the basic layer below is being replaced by a no-severity "look at these files" list, and its rules retired. Until then: JavaScript/TypeScript only for source-code analysis; language-agnostic config, migration, dependency and secret checks still apply to all files (see Language Scope). **CI and infrastructure rules dropped (user, 2026-12-03):** R006 (CI/CD) and R011 (infrastructure-as-code) were removed and their IDs retired (POLISH-TASKS P19, #64/#66); secret and production-config detection still cover those files. **Basic layer policy (user, 2026-11-27):** the product is "focused on JS/TS, with a basic layer of checks for DevOps and config anti-patterns". Non-JS checks (YAML, shell, Dockerfile, `.env`, Terraform, Helm, …) cover the common forms only; their edge cases are neither fixed nor listed in `docs/KNOWN-LIMITATIONS.md` (user, 2026-12-03: "it's not really a limitation" when the tool states its JS/TS focus). A cheap fix for a frequent false alarm can still be approved case by case. **YAML (user, 2026-12-03):** "js/ts focus remains intact. no need to spend any resource on yaml". Existing YAML scanning (secrets, production settings) stays as it is; no fixes, tests, reviews or removal work on YAML (P11 dropped)
7. **Rule changes**: R003 flags migrations that are added as well as modified; R004 covers deleted migrations. R005 runs only on recognised dependency manifests (package.json, go.mod, Cargo.toml, requirements*.txt, etc., by basename) and inspects their patch for packages added, removed or upgraded. R008 (>500 lines) is not implemented but stays in the rule table
8. **Severity display**: Critical is its own level in bright red; high is orange, medium yellow, low sky, none grey. In per-file counts, "None" means scanned with no findings; unscanned files without findings appear only in a separate "Not scanned" note
9. **PR state**: `open`, `closed` or `merged`. GitHub reports merged PRs as `closed` plus a `merged` flag; the client maps that to `merged`
10. **API contract**: The frontend uses only `GET /api/pr?url=<PR URL>` (metadata) and `GET /api/pr/analysis?url=<PR URL>` (changed files, summary, findings). There is no summary endpoint. Errors return `{ error }` with 400, 401, 403, 404, 405, 429 or 500. **Limit per visitor (S6-T12, user 2026-12-04):** both routes share one count per visitor address, 10 requests (5 analyses) per minute (`RATE_LIMIT` in `lib/constants.ts`, counted in `lib/rate-limit.ts`); over it, a 429 with `Retry-After` and no GitHub request. Counts are in memory only, and addresses are never stored or logged. **300-file limit (S6-T13, user 2026-12-04):** `GET /api/pr/analysis` answers 400 for a PR with more than 300 changed files (`MAX_CHANGED_FILES`), checked with `changed_files` from `pulls.get` before any files are fetched; no partial analysis. **Operations endpoint (P18, user 2026-12-03):** `GET /health` returns `{ status: "ok", release: "<commit sha>" }` with `Cache-Control: no-store` and never calls GitHub; deploy, rollback and the live site check use it, and the frontend doesn't. **AI payload (planned, S7-T3, user 2026-12-06):** `GET /api/pr/assessment-payload?url=<PR URL>` returns the filtered AI payload (public repos, up to 30 KB) for the browser to send to Claude or offer to copy and download; it takes no key, and there is no `POST /api/pr/assessment`. **Server (S6-T17, user 2026-12-04):** the routes are in `server/routes/` and run on Hono; `server/app.ts` maps paths to them and answers other methods with a 405 and unknown paths with a 404, both as JSON
11. **Guarded client fetches**: All frontend requests go through `lib/api.ts`, which uses an endpoint allowlist, a 20s timeout, cancellation when the visitor leaves the page, a JSON content-type check, and Zod validation of the response shape (`lib/schemas/`) before the UI uses it. A new submit is ignored while an analysis runs and for 3 seconds after it ends (S6-T8)
12. **R015 scope**: R015 flags only writes to `window.location` (assignment, `.href =`, `.assign()`, `.replace()`) whose value isn't a plain relative or `http(s)` string literal, because a `javascript:` URL can run script in the user's browser. Severity is high. `fetch`/`axios`/HTTP calls are no longer flagged: whether a call is guarded (validation, timeout) can't be told from a diff. `eval()` and other code-execution sinks are R016
13. **Affected Areas**: Changed files are grouped by area (Auth, Database, Configuration, Tests, Security) from their path-rule findings (the CI/CD and Infrastructure areas went with R006/R011). A file can appear in more than one area. Its badge in an area shows the highest severity among that area's findings, not the file's overall severity, which the changed-files table already shows
14. **LLM keys (planned; AI work on hold until the S7-T16 due diligence, user 2026-12-06)**: AI assessment uses Claude only ("stick to one idea and do it well"), with the user's own Anthropic API key (the UI never calls it "bring your own key"; user, 2026-12-06). No other AI platforms are planned. The app has no AI key of its own. **The key never reaches our server (user, 2026-12-06):** the browser sends the payload straight to Anthropic with the user's key; our server only builds the filtered payload. The key is held in page memory for one call and never stored, on the server, in the database, in browser storage, in the URL or in logs. A strict Content-Security-Policy (S7-T14) limits the page to our API and `api.anthropic.com`. Without a key, the same payload can be copied or downloaded to paste into the user's own Claude
15. **No impact analysis (affected files, suggested tests)**: GitHub code search was rejected for its rate limit (about 10 searches per minute), and downloading or cloning the repository doesn't fit Vercel functions (no `git`, memory and time limits). Sprint 4 measures blast radius from the changed-file list instead, with no extra GitHub requests
16. **AI assessment (planned, on hold pending S7-T16) is optional and selective**: deterministic results stand on their own. Only findings where a rule can locate a change but not judge it (R002, R012, R013, R015, R016) are sent, as flagged JS/TS lines with context, public repositories only, capped at 10 KB (10,000 bytes, UTF-8) per request; copy and download of the same payload up to 30 KB. Only JS/TS source code is ever sent: for security reasons, secrets, database schema, production configuration, CI workflows and infrastructure files (R007, R003, R004, R009; CI and infrastructure files aren't JS/TS) are never sent, and neither is any hunk the secret detectors match. Deterministic findings (R001, R005, R010, R014, R018) are deliberately not sent. The UI states both reasons. The AI adds a verdict next to a finding; it never changes the rule's severity
17. **Blast radius**: computed from the changed-file list only, with no extra GitHub requests. File count excludes lockfiles, test snapshots, assets, binaries, files with no patch and 0/0 lines (binaries, empty files, content-free renames, mode-only changes) and `unchanged` files. Directory spread counts top-level modules (first folder, or first two under `src`, `lib`, `app`, `packages`, `apps`, `libs`, `services`, `modules`), ignoring case, and leaves out tests, fixtures, `*.md`/`*.mdx` and a top-level `docs/`. Levels: files 1–10/11–30/31+, modules 1/2–3/4+; the overall level is the higher of the two, with no numeric score. The test-to-code ratio (JS/TS only; added, modified or renamed files with content changes) is a separate signal and doesn't raise the level. Shown with neutral badges, not severity colors
18. **R018 script permission change**: severity medium. A heuristic, because GitHub doesn't send file modes: status `modified`, no patch, 0/0 lines, and a runnable path (extension `sh`, `bash`, `zsh`, `ksh`, `fish`, `command`, or any file under `bin/`, `scripts/`, `.husky/`, `.githooks/`). Runs on every file, including unscanned ones; not JS/TS-gated; no Affected Area. The message always says "likely". R017 (exported signature changed) was dropped before merge: TypeScript's type check already catches broken callers, so it only helped plain JavaScript
19. **Hosting (user 2026-12-02; live since 2026-12-03)**: the app moved from Vercel to our own VPS (RackNerd KVM, Ubuntu 24.04, 1 GB RAM, 1 CPU, chosen for cost). GitHub Actions runs the checks and builds; the server only runs the result, with no access log. **No Next.js server in production (S6-T17, user 2026-12-04):** Caddy serves the static pages from `site/` and passes the rest to the Hono API under systemd. Caddy lets only GET and HEAD through. (The `POST /api/pr/assessment` exception added in S6-T17 is removed in S7-T19, which also adds `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` and `Permissions-Policy` headers; the full CSP follows in S7-T14 after the Vite build. The AI call goes from the browser to Anthropic, not through us.) Static export doesn't support Cache Components, so don't take a Next.js major version that makes them mandatory. A change to the Caddyfile needs a `setup.sh` run by the user. Deploys run only on merge to `main`, which the user does. Server IP, keys and tokens live in GitHub secrets and on the server, never in the public repo. Domain `prrev.you` with HTTPS (Caddy, Let's Encrypt). HTTPS is required for Sprint 7's AI assessment with the user's own key (the page that takes the key must not be tampered with)


