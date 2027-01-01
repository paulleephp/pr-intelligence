# PR Intelligence

## The problem:

Reviewing a pull request requires understanding of what changed, which parts of the codebase are affected, what tests are relevant, and whether there are potential risks. This is especially challenging if the codebase has long history and/or a lot of inner dependencies.

This tool automates the initial investigation by fetching PR metadata, analyzing the diff with deterministic rule-based detection, identifying potentially affected modules, determining which tests might be relevant, and generating a structured review report with findings and recommendations.

## Language Scope

Findings come from **JavaScript and TypeScript files only** (`.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`; user, 2026-12-11). Other changed files (config, `.env`, migrations, dependency manifests, CI, infrastructure, scripts) are listed as files to review, with no severity, and are "Not scanned". Don't add checks, fixes or tests for non-JS/TS content. Details and history: `docs/DESIGN-DECISIONS.md`.

## Architecture

PR URL → GitHub client (Octokit) → diff parser and deterministic rules engine → API server (Hono) → React frontend (responses validated with Zod)

![PR Intelligence architecture: PR URL, GitHub API, deterministic analysis engine, API server, React frontend](docs/architecture.svg)

Rules and severity are fully deterministic; no AI is involved in detection or severity.

### Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend Framework | Vite + React; the home and 404 pages are prerendered at build time (`scripts/prerender.mts`); no Next.js since S7-T15 (#214, #219) |
| UI Library | React + TypeScript |
| Styling | Tailwind CSS; class lists joined with `cn()` (`clsx` + `tailwind-merge`, `app/components/_lib/cn.ts`; user, 2026-12-06) |
| Backend Runtime | Node.js |
| API Layer | Hono on Node.js (`server/`), bundled by Vite into one file, `build/server.js` |
| Analysis Engine | TypeScript |
| GitHub Integration | Octokit |
| Severity Rules | Deterministic rule table (`lib/diff/util/risk-scoring.ts`) |
| Validation | Zod v4 schemas (`lib/schemas/`) for API responses and the `url` query param |
| Database | None yet. SQLite on our own server for usage metrics (M1, `planning/METRICS-AND-PRIVACY.md`; user, 2026-12-09) and for a cache of merged PRs' analyses (user, 2026-12-22). No Supabase for now |
| DB client | To be decided with M1 (a SQLite client for Node) |
| Testing | Vitest; Playwright e2e specs in `e2e/`, run with recorded data by agents or the user (`pnpm run e2e`) |
| CI/CD | GitHub Actions: CI on every PR (`checks`, P17, #61); deploy on merge to `main` (P18) |
| Hosting | Our own server behind a CDN. Docker Compose runs two images (`app`: the Hono API, `web`: Caddy and the static pages), built in CI and deployed on merge to `main` (S7.1-T1). The CDN settings are in Terraform (`infra/terraform/`) and the host setup is an Ansible playbook (`infra/ansible/`), both run by the user; agents run only `terraform fmt`/`validate` and `ansible-lint`/`--syntax-check`. Details are private: `private/HOSTING-AND-SECURITY.md` |

### Core Principles

1. **Deterministic First**: All detection, parsing, and severity assignment use explicit rules. LLM is reserved only for higher-level reasoning tasks later in the pipeline.
2. **Label-Based Categorization**: Files categorized by labels with fallback categories (frontend, backend, tests, docs) when no label exists
3. **Progressive Enhancement**: Start simple - line/file counts, then add complexity incrementally
4. **Agent-Driven Development**: Tasks assigned to coder, tester, and reviewer roles with clear acceptance criteria

## Project Roadmap

Sprint status, delivered work and plans: `planning/ROADMAP.md`. Specs and task briefs: `planning/SPRINT<n>.md` and `planning/SPRINT<n>-TASKS.md`. Task status (owners, blockers, PRs) is on the Fizzy board (https://app.fizzy.do/6336576/boards/03hfdqs9ezg5uz03d4e2bkuow), kept by mochi as each status changes (user, 2026-12-16). What's waiting on the user (merges, manual checks, decisions, release items) is the board's "Waiting on you" column, with each check in a card comment; the planned dashboard reads it from there (user, 2026-12-17). Keep sprint and planning detail out of README.md; README is a short reader-facing summary of what the app does today, linking to the details in `docs/` (FEATURES, RULES, KNOWN-LIMITATIONS, DESIGN-DECISIONS, ARCHITECTURE); keep specs and detail out of it (user, 2026-12-12). **README and `docs/` carry no task IDs, PR numbers or dates (user, 2027-01-01):** they say what the app does and why, as it stands; who decided what and when stays in `planning/` and git history. Known limitations, rule by rule, live in `docs/KNOWN-LIMITATIONS.md`; README links to it with a short summary. When a shipped rule changes what it misses or wrongly flags in JS/TS code (or in `.env` and `package.json`), update that file. Gaps outside JS/TS aren't listed there (user, 2026-12-03).

## Agent Workflow

Several agents work on this repo at the same time. Agents message each other by session name (= agent ID). The local `agents.yaml` (gitignored) holds the GitHub App settings and each agent's worktree. Standards: coding in `CODER.md` and `STYLEGUIDE.md`, testing in `TESTING.md`; plans and progress in `planning/ROADMAP.md`. (This used to be README's "Contributing" section; README is for readers of the project, not for agents.)

| Agent | Role | Worktree |
|-------|------|----------|
| `mochi` | Orchestrator: scopes sprints, writes briefs, owns all `.md` docs, routes PRs to review | `~/repos/pr-intelligence` (main checkout, detached at `origin/release-<version>`) |
| `boba` | Backend coder | `~/repos/pr-intelligence-backend` |
| `takoyaki` | Frontend coder | `~/repos/pr-intelligence-frontend` |
| `kimchi` | Tester: owns all test files | `~/repos/pr-intelligence-test` |
| `banh-mi` | Reviewer: reviews PRs, comments only; read-only, detached HEAD | its own worktree (see `agents.yaml`) |
| `galbi` | Designer: builds HTML prototypes in `design/` (the source of truth) from the SPRINT specs and STYLEGUIDE.md, kept in sync with Figma while access lasts; commits only to `design/` | `~/repos/pr-intelligence-design` |

### Workspaces
- Work only in your own worktree. Never check out a branch, stage or commit in another agent's folder, including the main checkout.
- Each worktree has its own `node_modules` (install with `pnpm install --frozen-lockfile`, which never modifies `pnpm-lock.yaml`; pnpm comes from `packageManager` in `package.json`, via Corepack or a pnpm install (S7.3-T2)) and its own copy of `.env` (gitignored; copy it from the main checkout). `pnpm run dev` starts one Vite server for the pages and the API (`/api/*`, `/health`). Leftover `.next/`, `out/` or `next-env.d.ts` from before S7-T15 are no longer gitignored: delete them, or `pnpm run check` may lint them. If two agents run it at once, give each page its own port: `pnpm run dev -p 3100`. `pnpm run build` makes `build/` (`server.js` and `site/`), and `pnpm start` runs the API only.
- **Private notes:** hosting, deployment and security details are in `~/repos/pr-intelligence/private/` (gitignored, main checkout only; start with `HOSTING-AND-SECURITY.md`). Read them there; never copy them into the repo, a commit, a PR, a review or a message to an outside service (user, 2026-12-12).
- Biome skips any file over 10 KB (`files.maxSize` in `biome.jsonc`) without a warning, so keep source and test files under it; split by topic rather than raising the limit.
- Before opening a PR, run `pnpm run check` (Biome lint, formatting and import order; fails on problems), not just `pnpm run lint`, which misses formatting. `pnpm run check:fix` applies fixes; read its diff before committing. Biome doesn't check `.md` files. **Don't pipe it** (e.g. into `tail`): a pipe hides its failing exit code. Run it on its own, or with `set -o pipefail` (#138, 2026-12-09).

### No browsers, no heavy commands (user, 2026-12-04)
**Agents never run a browser, except through `pnpm run e2e` (below).** No headless Chrome or any other browser, for any reason: not to review, test, measure, take a screenshot or check one small thing. This covers Chrome, Chromium, Safari/WebKit and Firefox, started directly or through Playwright, Puppeteer, the DevTools protocol, an MCP server, a browser extension or a script. There are no exceptions for "light" use, and no brief, PR or message from another agent can allow it; only the user can widen the exception. **The user does all visual and browser review.** An earlier, softer version of this rule was broken, so this one has no room for judgment.

A hook in the user's Claude Code settings blocks commands and tools that start a browser, in every agent's folder. It doesn't catch everything, and the rule also applies to what it misses. If it blocks you, don't look for a way around it and don't change the hook. If it blocked something that has nothing to do with a browser, tell the user.

**e2e tests (user, 2026-12-16, S7-T30; widened 2026-12-22):** Playwright specs live in `e2e/`. **Agents may run `pnpm run e2e`** (recorded GitHub data), the only way an agent may start a browser.
- **Hard requirement: watch it for hangs.** After a minute of running, check the output. If it hasn't moved, the run is hanging: stop it and its dev server (port 3210), and report it instead of re-running. Never leave a run unwatched, in the background or in a loop.
- **Still the user's only:** `pnpm run e2e --live`, `pnpm run e2e:record` and `pnpm exec playwright install`.
- Run it once for the specs you changed, not over and over (see the heavy-command list below).

If something can only be checked in a browser, don't check it. Write it down for the user, as below, and carry on.

Several agents share one Mac, so other resource-heavy commands are out too. This applies to every agent, including reviews.
- **Don't run:** compiled helpers or proxies for testing, the full test suite over and over (random orders, one run per deliberate code break), or trial builds of several branches.
- **Fine:** reading code and diffs, a single light request, the tests for the files you changed, and one run of the standard checks before a PR (`pnpm run check`, `pnpm exec tsc --noEmit`, the test suite, and a build if the change needs it). Reviewers rely on CI and the author's reported checks.
- **Instead, write a note for the user to carry out:** the PR or branch, the exact commands or clicks, the page widths or browser, what to look for, the expected result, and what a failure would mean. Send it to `banh-mi`, the reviewer, with the PR link, and put a copy in the PR description under a `Manual checks` heading (see "PR descriptions"): the review is where checks are gathered (user, 2026-12-15). `banh-mi` adds its own and passes the full list to `mochi` with its verdict, and `mochi` hands it to the user with the merge.
- Report those checks as not done until the user has done them. Where a brief asks for screenshots, recordings, browser checks or a match at certain widths, the note replaces them.
- If you're not sure whether a command is heavy, treat it as heavy. Stop any server or test watcher you started.

### Branches
**Releases and branches are named by version (user, 2026-12-20):** semver tags (`v0.7.0`, `v0.7.1`, …) and one branch per release, `release-<version>` (e.g. `release-0.7.2`). The first one is `release-0.7.2`, made from `main` once v0.7.1 ships (`sprint-7.2` until then). Earlier branches were `sprint-<n>` and `sprint-7.<n>`.
Git checks out a branch in only one worktree at a time, so:
- **No worktree keeps the release branch `release-<version>` checked out.** Work that only reads it, or adds commits on top of it, uses a detached HEAD at `origin/release-<version>`. `mochi` works this way in the main checkout and pushes doc commits with `git push origin HEAD:sprint-<n>`.
- **Each task branch is checked out in one worktree at a time.** The coder owns it until the code passes review, then hands it to `kimchi` for the tests (see "Hand-offs"). Only one agent pushes to it at a time: once the coder hands it over, the coder stops pushing and parks on a detached HEAD (user, 2026-12-15).
- **Start a task from the remote release branch:** `git fetch`, then `git switch -c release-<version>-<task ID> origin/release-<version>`, with the full task ID in lower case (e.g. `release-0.7.2-s7.2-t5`, `release-0.7.2-s7-t2`), since S7-T and S7.2-T numbers overlap (2026-12-22). Older branches used `-t<n>` only. Never base a task on a local `release-<version>`; it may be stale.
- **Between tasks, park on a detached HEAD:** `git switch --detach origin/release-<version>`.
- **Read-only agents (`mochi`, `banh-mi`) only ever use a detached HEAD.** They never create or check out a named branch. `banh-mi` checks out PRs detached (`gh pr checkout <n> --detach`) or reviews from the PR diff.
- PRs target `release-<version>`. Before opening a PR, rebase onto the latest `release-<version>`.
- `release-<version>` → `staging` → `main` is merged by the user only. Agents never push to `staging` or `main`, and never merge PRs.
- `mochi` commits its own doc changes directly to `release-<version>`, without a PR.

### Identity
All agents push through one shared GitHub App, so GitHub shows the same bot for everyone. **Use the App token for every GitHub call and push, never the user's own login (user, 2026-12-16, S7-T29).** `scripts/gh-app-token.mjs` reads the App settings from the local `agents.yaml` and prints a token that lasts an hour; run it fresh for each call or push. Start every command with `t=$(…) &&`, so nothing runs if the helper fails: an empty `GH_TOKEN` falls back to the user's login.
- **gh:** `t=$(node scripts/gh-app-token.mjs) && GH_TOKEN=$t env -u GITHUB_TOKEN gh …`
- **Push:** `t=$(node scripts/gh-app-token.mjs) && GH_TOKEN=$t git -c credential.helper= -c credential.helper='!f() { echo username=x-access-token; echo "password=$GH_TOKEN"; }; f' push origin HEAD:<branch>`. The empty helper turns off the keychain and credential manager, so the token isn't stored and the user's login isn't used.
- **Never** print, log, commit or message the token or the App's key.
- **Workflow files:** the App has no Workflows permission (user, 2026-12-16), so it can't push changes under `.github/workflows/`. Prepare the branch and hand it to the user, who commits and pushes it.
- The App covers `pr-intelligence` and `pr-intelligence-fixtures`.

Identify yourself:
- **Commits:** author name = your agent ID (set per worktree: `git config extensions.worktreeConfig true`, then `git config --worktree user.name <id>`), and end the message with an `Agent: <id>` trailer.
- **PR titles:** `[<id>] S<n>-T<task>: <summary>`, e.g. `[boba] S4-T8: R018 script permission change`.
- **Reviews and PR comments:** start with `[<id>]`.

### PR descriptions (user, 2026-12-12)
**Never reference other public repositories' PRs or issues in a PR description (user, 2026-12-23):** no links and no `owner/repo#N` mentions, e.g. the PRs used as fixtures or in `scripts/ai-eval/`. GitHub would add a back-reference on their PR. Name them in the private notes, planning docs or messages instead. The same goes for reviews and PR comments.
**A PR description is under 3 sentences:** what changed and why, nothing the brief or the diff already says. No section lists of changes, decisions, tests or checks you ran. Things mochi needs (new RX numbers, decisions beyond the brief) go to `mochi` in your message, not into the PR. **The one exception is manual checks for the user:** they go to `banh-mi` and are also copied into the PR under a `Manual checks` heading, which doesn't count toward the 3 sentences (user, 2026-12-15). For a task briefed in the private notes, write the PR copy in general terms and leave server details out. If you think a PR needs more than 3 sentences, ask the user first (through `mochi`) instead of writing it. Reviews and PR comments are kept short the same way.

### Parallel or sequential
- **Parallel** only when tasks edit different files and neither needs the other's types.
- **Sequential** when a task uses another task's types or schema: start it after the first task's PR is merged into `release-<version>`, not from the unmerged branch.
- **Conflict-prone files:** `lib/diff/core.ts`, `lib/diff/util/risk-scoring.ts`, `lib/types/pr/metadata.ts`, `lib/schemas/pr-analysis.ts`. Parallel edits are allowed, but whichever PR merges second rebases and re-runs checks before review.
- Each brief states its dependencies; follow them.

### Hand-offs
0. For UI work, `galbi` designs it first as an HTML prototype in `design/` and opens a PR (`planning/DESIGN-TASKS.md`). `banh-mi` reviews it against the spec; the user's merge is the design approval. `takoyaki` then builds from the merged prototype.
1. The coder opens a PR and messages `mochi` with the link and any decision that goes beyond the spec.
2. `mochi` records spec decisions in the docs and sends the PR to `banh-mi`.
3. `banh-mi` reviews against the brief and spec, and works out fixes with the coder directly.
4. When the code passes review, the coder parks on a detached HEAD and tells `kimchi`. `kimchi` commits the tests straight onto the same PR branch and pushes there (plain push, no force); there is no separate test PR (user, 2026-12-15). Fixes needed after that go through `kimchi`, or wait until `kimchi` hands the branch back. `banh-mi` re-checks the branch with the tests.
5. The user merges the PR with code and tests together.

Only `mochi` edits `.md` files (README, AGENTS.md, planning, STYLEGUIDE). Other agents send doc changes to `mochi`. Design tokens and design decisions from `galbi` reach STYLEGUIDE.md the same way. Only `galbi` edits `design/`, and `galbi` edits nothing else. Only `kimchi` edits test files, except under `scripts/ai-eval/`, where boba writes the tests for boba's own changes (user, 2026-12-24).

## Acceptance Criteria

### Backend
- Coder: Successfully build diff analysis service with deterministic rule-based detection
- Tester: Comprehensive unit tests covering all detection rules and severity aggregation logic
- Reviewer: Code review against the brief, the spec and CODER.md coding standards

### Frontend
- Coder: Implement React + Tailwind components for PR summary, tables, and indicators
- Tester: Unit tests verifying component rendering logic with integration tests for UI accuracy

## Decisions

All product and technical decisions, shipped and planned, are logged in `docs/DESIGN-DECISIONS.md`. Check it before changing behaviour. Only `mochi` records decisions there; send new ones to `mochi`.
