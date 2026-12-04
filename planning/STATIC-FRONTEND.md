# Static frontend and Hono API server

**Status: merged into `sprint-6` (#108, #109 with #110, docs), 2026-12-04; not released yet.** Checked first in S6-T15 (boba): it can be done. Go-ahead from the user, 2026-12-04, given to boba ("ok start the replacement"). Task A is merged (#108). **Task B is part of the Sprint 6 release** (user, 2026-12-04: "b will be part of it"), so the AI route in Sprint 7 is written once, for Hono. Release steps: `SPRINT6-TASKS.md` "Release".

**Goal:** Next.js no longer runs in production. Caddy serves static pages, and a small Hono server answers `/api/pr`, `/api/pr/analysis` and `/health`. Next.js stays as the build tool.

**What was tested:** one trial build with `output: "export"` and the routes moved aside passed, with type checking off, because the tests import the moved routes. The Hono server and the Caddy setup come from reading code and docs, not from a test.

## Findings
- **Static export:** it doesn't work with `cacheComponents` and `partialPrefetching`, so both go off. Nothing is lost today: one page, no `use cache`, no `next/link`.
- **What needs a server:** only the three routes. The export has the page, `404.html`, `icon.svg`, fonts and images (1.2 MB).
- **Moves to `server/`:** the routes and `app/api/_lib/`, with small rewrites to the standard `Request` and `Response`. `lib/rate-limit.ts`, `lib/visitor.ts`, `lib/github`, `lib/diff`, the schemas and the frontend don't change.
- **`RELEASE_SHA`** comes from `next.config.ts` today; the server's build has to fill it in.
- **New packages:** `hono` and `@hono/node-server`, neither with runtime dependencies. Vite, already installed, should be able to bundle the server into one file.
- **Caddy takes over:** compression, long caching for `/_next/static`, no long caching for HTML, and `/privacy` → `privacy.html`. It serves a file from `/opt/pr-intelligence/current/site` if it exists, and otherwise passes the request to Node. Old releases have no `site/`, so rollback should keep working across the switch.
- **Deploy:** `deploy.yml` packages `server.js` and `site/`; `release.sh` drops the `.next/cache` link; `check-site.sh` also loads one `/_next/static` file. systemd, `rollback.yml` and the health check stay the same.
- **Local development:** `next dev` plus Hono on another port, with a development-only rewrite for `/api` and `/health`.

## Gains
- Next.js server security fixes stop being urgent.
- A small bundle instead of the 16 MB standalone folder; probably less memory (not measured).
- The page stays up while the API restarts.

## Risks
- **Next major version of Next.js:** its docs say Cache Components will always be on, and static export doesn't support them. Don't take that upgrade until export works with it.
- **`setup.sh` forgotten:** the user runs it once, from the branch with the new Caddyfile, before the merge to `main`. Otherwise the new release has no home page. Expect a few seconds of downtime.
- **Caching or compression mistakes in Caddy:** tests don't cover them, so task B needs a "Manual checks" note for the user.
- **405:** Hono doesn't answer it by itself for other methods, so the routes keep doing that. Next.js also answers HEAD by itself today; B has to check what Hono does with HEAD and with methods that have no handler (banh-mi, #108).

## Decisions
- **Next.js upgrade reminders off (user, 2026-12-04):** `experimental.agentUpgrade: false` in `next.config.ts`, in task B. Otherwise `next dev` adds a block to AGENTS.md on every run, and the next major version is held back anyway (see Risks).

## Tasks
- **A (boba, XS), merged (#108, 2026-12-04):** replace `NextRequest` and `NextResponse` with the standard `Request` and `Response` where the routes are now. Can ship alone.
- **B (boba, M), merged (#109):** `server/`, the moved routes, static export, `deploy.yml`, `release.sh`, `check-site.sh`, the Caddyfile and local development, in one PR, because the export fails while the routes are in `app/`.
- **C (kimchi, S), merged into B's branch (#110):** the test changes, as a PR into B's branch: new imports in `api-pr.test.ts`, `api-rate-limit.test.ts`, `health.test.ts` and `test-utils.ts`, and `server/` in `vitest.config.ts`.
- **D (mochi, S), done:** `docs/DEPLOY.md`, AGENTS.md (tech stack, decisions 10 and 19), the architecture text and diagram.

**One `setup.sh` run:** B's Caddyfile also includes what Sprint 7 needs there: `POST /api/pr/assessment`, the HSTS header, and a proxy timeout long enough for an AI call (S7-T3). Until that route exists, the server answers the POST with an error and does nothing.

**The new Caddyfile must work with the release that is live now.** The user runs `setup.sh` before the new release is deployed, so for a while the new Caddy serves the old Next.js server, and again after a rollback. The PR says how this was checked, and what the user should look at after running it. If the usage metrics (`METRICS-AND-PRIVACY.md`, M1) are ready at the same time, their systemd change can go in the same run.
