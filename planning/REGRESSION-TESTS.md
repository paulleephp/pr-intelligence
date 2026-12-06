# Regression tests for the built app

**Status:** planned. RT1 comes right after the Sprint 6 release and before the staging site (`STAGING.md`); the user agreed to this order, 2026-12-04. RT2 has no date yet.
**Why (user, 2026-12-04):** "Can we actually turn this into regression testing item ticket, possibly using playright if applicable?" "This" is the manual check of the Caddyfile in #109 (list 1). Today no test covers `deploy/Caddyfile` or the page in a real browser.

**Goal:** CI tests the built app behind a real Caddy with our Caddyfile, so nobody has to repeat that check by hand. It runs in CI only, not on the Mac (AGENTS.md "No browsers, no heavy commands").

## RT1. HTTP checks (boba: CI job and start script; kimchi: tests; S)
**Depends on:** #109 merged. Can ship without RT2.
- **Setup:** `npm run build`, start `build/server.js`, and start Caddy with a local copy of `deploy/Caddyfile`, changed only as the `sed` command in #109 does. Pin the Caddy version and check its checksum (the user tested with 2.11.9).
- **Caddyfile:** `caddy validate` and `caddy fmt --diff`.
- **Pages:** `/` gives 200 with `no-cache`; a `/_next/static` file gives the one-year `immutable` header; both are compressed, and HSTS is set.
- **Not found:** `/nope` gives the HTML 404 page, `/api/nope` the JSON 404.
- **Methods:** `POST /api/pr` gives 405 with `Allow: GET, HEAD`. `POST /api/pr/assessment` gives 405 too once S7-T14 removes its Caddy exception (the AI call goes from the browser to Anthropic since 2026-12-06).
- **Old releases:** without `build/site`, `/` reaches the app. This protects a rollback to a release from before the static pages. Remove it once none of those are kept.
- **No GitHub requests** and no token.
- **Runs on:** every PR.

## RT2. Browser tests with Playwright (kimchi: tests; boba: CI job; S to M)
**Depends on:** RT1.
- A few tests in one browser: open the page, analyze a PR and see the results, with no failed requests for the logo, fonts or images and no console errors; an invalid link shows the error message; `/nope` shows the 404 page.
- `/api/pr` and `/api/pr/analysis` are answered from fixtures with Playwright's request mocking, so CI doesn't depend on GitHub or a token.
- No screenshot comparisons.
- **The browser runs on GitHub only.** Agents write these tests without running them locally, don't install a Playwright browser on the Mac, and use the CI result to fix them.
- **Runs on:** PRs into `staging` and `main` only, because it downloads a browser.

**Docs (mochi, after merge):** TESTING.md (the "No browser E2E tests" gap), AGENTS.md (tech stack), and the manual checks these replace.
