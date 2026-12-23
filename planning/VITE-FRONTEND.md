# Frontend without Next.js: Vite (plan, not scheduled)

**Status:** unblocked 2026-12-23 (S7-T7 merged, #209). **V1 and V3 ship together (mochi, 2026-12-23):** V1 can't build alone while `app/layout.tsx` uses `next/font/google` and six components plus `lib/image-loader.ts` use `next/image` (a Vite build fails or emits `/_next/image` URLs that Caddy answers with 404). So V1 (boba: build, prerender, entry files, `/assets/` on the server side) and V3 (takoyaki: fonts and images) share one branch, `release-0.7.2-s7-t15`, owned by boba as the only pusher; takoyaki sends commits by SHA, and it goes to review as one PR. V2 (dev server, the `ci.yml` typegen line for the user to push) follows as its own PR. **V1 progress (boba, 2026-12-23; 025d3ce, d54f423 on the branch, no PR yet):** Caddy serves `/assets/*` as immutable and answers every `/_next/*` with 404; `check-site.sh` looks for `/assets/`; the purge script and cache rule skip both folders; Vite client config, `index.html`, `src/main.tsx`, `src/entry-server.tsx`, `src/App.tsx`, a minimal 404 page (`src/NotFound.tsx`) and `scripts/prerender.mts` are in; the build runs to the prerender, which fails only on `next/image` (V3). `app/icon.svg` moves to `public/icon.svg`; the "use client" warnings are silenced in `vite.config.mts`. Kept for V2: `app/layout.tsx`, `next.config.ts`, `next dev`; the `ci.yml` typegen removal is a patch for the user, landing with V2. **V3 done (takoyaki, 2026-12-23; abb1bd8 images, 4175eab fonts, sent to boba to cherry-pick):** 5 components used `next/image` (not 6), now plain `<img>`; fonts are Fontsource with fontaine fallbacks, Latin only, wired in `app/globals.css` and preloaded in `index.html`. For V4 (kimchi): three test files still depend on `next/image` or the deleted `lib/image-loader.ts`. For V5 (mochi, on merge): STYLEGUIDE.md's "Next.js Image Component" section goes; it still says to always use `next/image`. **V1+V3 in review (#214, 2026-12-23):** the build passes with the prerender; `index.html` and `404.html` have no inline script (one module script plus preloads). JS 119 KB gzip in one file, against about 180 KB with Next (2026-12-04); CSS 9 KB gzip. Five Biome `noImgElement` warnings go when `next` leaves in V2. CI stays red until kimchi's V4 (three tests on the deleted loader, and `Landing.test.tsx` expecting `loading="eager"`). **After merge the user runs `terraform apply`:** the cache rule also skips `/assets/`. Open for the user: React 19's prerender preloads non-lazy images, so phones fetch 4 small machine SVGs they hide (`fetchPriority="low"` would stop it); the 404 page (`src/NotFound.tsx`) is minimal and undesigned (a designed one would be a galbi task). **V4 done (kimchi, 9e8a7cb on #214, back with banh-mi):** the tab-icon check moves to `public/icon.svg`, and Vitest now also runs `src/**/*.test.tsx`; both go into TESTING.md with V5. **V1+V3+V4 merged (#214, 2026-12-23).** V5 done: STYLEGUIDE's image section and TESTING.md updated. Left: V2 (boba, now unblocked), `terraform apply` (user, any time), the `curl` checks after the production deploy. **User's checks on #214 (2026-12-23):** all pass; the 404 page loses its "Analyze a pull request" link (user), done by boba with kimchi's updated test, then banh-mi re-checks. During the switch, the purge script and cache rule leave out both `/_next/static/` and `/assets/`, so open tabs keep the chunks they still need. Scheduled as **S7-T15** (user, 2026-12-06): after Sprint 7's prioritized tasks (S7-T6, S7-T9, S7-T7) and before S7-T14 (CSP) and S7-T4 (AI section), so later tasks no longer rely on Next.js. Sprint 6 already removed the Next.js *server* (S6-T17); this removes Next.js as the *build tool* and client runtime.

## Why
- **Smaller page:** the Next.js client runtime (router, hydration, RSC payload) is about 49 KB gzip of the page's ~180 KB of JavaScript (build of 2026-12-04). React stays.
- **No Next.js upgrade churn:** today we must avoid any major version that makes Cache Components mandatory (static export doesn't support them).
- **One dev server:** Vite with Hono as middleware, instead of `next dev` plus the API forwarded to it.
- **Easier strict CSP (S7-T14):** Next.js puts its RSC payload in inline `<script>` tags (`self.__next_f.push`); a Vite build has none, so the policy needs no inline-script exceptions.

What we give up: server components (static parts like Header and Footer are hydrated too; they're small), `next/font`'s and `next/image`'s conveniences (replaced below), and built-in routing (one page plus 404 today; a new page means adding our own).

## How it works: prerender
1. `vite build` writes the client JavaScript and CSS (hashed) and an `index.html` with an empty `<div id="root"><!--app--></div>`.
2. `vite build --ssr src/entry-server.tsx` builds the same components as a Node module exporting `render(page)`, which calls `renderToString`.
3. `scripts/prerender.mts` (about 20 lines, no dependency; user agreed 2026-12-06) puts `render("home")` into `index.html` and `render("404")` into `404.html`, and fails the build if a page comes out empty.
4. In the browser, `src/main.tsx` calls `hydrateRoot`: the HTML shows at once, React attaches when the JavaScript arrives, as today.

Rule: components render the same on the server and in the browser; `window`, `matchMedia` and reduced motion are read in `useEffect` only (already the rule under Next.js). Not used: prerenderers that start a browser (`vite-plugin-prerender`, `prerender-spa-plugin`), which the no-browser rule forbids anyway. `vite-prerender-plugin` is the fallback if the script grows.

## Replacements
- **Images (user agreed 2026-12-06):** plain `<img>` with `width`, `height`, `loading="lazy"` (eager where S6-T19 made them eager) and `decoding="async"`. GitHub avatars get a ~10-line `Avatar` helper that builds `src` and a 2× `srcSet` with GitHub's `?s=<px>`, replacing `lib/image-loader.ts`. No image library: all site images together are 44 KB.
- **Fonts:** Fontsource packages (`@fontsource-variable/ibm-plex-sans`, `@fontsource/ibm-plex-sans-condensed` 600, `@fontsource/ibm-plex-mono` 400, Latin only), preloaded in `index.html`, plus the `fontaine` Vite plugin for fallback metrics (no layout jump). Same files as `next/font` serves today, so no size change; the size saving came from D17/S7-T13.
- **Metadata and icon:** `<title>`, description and `icon.svg` move into `index.html` / `public/`.

## Re-review after Docker, Terraform and the CDN (mochi, 2026-12-22)
The plan above predates S7.1-T1 (Docker Compose, Terraform, the CDN). Still valid: the reasons, the prerender, and the build contract (`npm run build` makes `build/server.js` and `build/site/`, which the Dockerfile copies unchanged). Changes to the tasks below:
- **V1, Caddy (in the repo now, `deploy/Caddyfile`, built into the `web` image):** the one-year `immutable` header moves from `/_next/static/*` to `/assets/*`; keep `respond /_next/image* 404` and answer other `/_next/*` with 404 too.
- **V1, the live-site check (`deploy/check-site.sh`, run by the deploy and rollback workflows):** look for `/assets/…js` instead of `/_next/static/…js`, or the first deploy fails its own check.
- **V2, CI:** remove `npx next typegen` from `.github/workflows/ci.yml`. A workflow file: the user commits it, landing with the PR.
- **V2, dev server:** `server/dev.mts` already runs Vite for the API beside `next dev`, so V2 is smaller: serve the page from the same Vite server and drop `next dev`, `next.config.ts` and its rewrites. Keep `npm run dev -- -p <port> -H <host>` working: Playwright's `webServer` uses it (port 3210).
- **V3:** about 6 app files plus `lib/image-loader.ts` import from `next/`, not 8.
- **V4:** run `npm run e2e` once (recorded data).
- **V1, CDN purge and cache rule (S7.2-T1, #212):** the purge script and the cache rule leave out `/_next/static/`; switch both to `/assets/` (and keep `/_next/` excluded until no old tab can ask for it).
- **CDN order:** once S7.2-T1 keeps HTML at the edge, an old cached page would point at `/_next/static/` files the new image lacks. S7.2-T1 (with its purge on every deploy and rollback) goes **before** S7-T15.
- **Open tabs during the switch:** a tab opened before the deploy may ask for old `/_next/static/` chunks and fail until reloaded. Accepted once (proposal; the user decides); S7-T11 (keeping old chunks) stays paused.
- **Not touched:** the old deploy scripts (`deploy/release.sh`, `setup.sh` and the rest), removed in S7.1-T2 (#210, 2026-12-23).
- **The AI section no longer needs Vite first:** "Ask Claude" (2026-12-22) loads no SDK and needs no `api.anthropic.com` in the CSP. S7-T14 (CSP) still comes after S7-T15, for the inline scripts.
- **Measure again:** the 49 KB figure is from 2026-12-04; V1 measures the current build once.

## Tasks (estimate 3–4 agent days)
| # | Work | Who | Size |
|---|------|-----|------|
| V1 | Vite client config, `index.html`, `main.tsx`, `entry-server.tsx`, prerender script; `npm run build` still makes `build/server.js` + `build/site/`. Hashed files move to `/assets/`; the server config changes too (details in `private/HOSTING-AND-SECURITY.md`) | boba | 1 day |
| V2 | `npm run dev` as one Vite server with Hono middleware; remove `next.config.ts`, `next-env.d.ts`, `next typegen` from docs | boba | ½ day |
| V3 | `<img>` in the 8 `next/image` files, the `Avatar` helper, fonts as above, `cn()` where classes change | takoyaki | 1 day |
| V4 | Tests: drop the `next/image` mocks, Vitest setup; a test that the prerendered `index.html` contains the hero | kimchi | ½ day |
| V5 | Docs: AGENTS.md Tech Stack and Workspaces, CODER.md, README, STYLEGUIDE fonts, `docs/DESIGN-DECISIONS.md` | mochi | ½ day |

Order: V1 → V2 and V3 in parallel → V4 → V5. The user checks fonts, images and first paint at 375 and 1280 px before it merges.
**Acceptance:** same pages, same look; `index.html` has the full first screen as HTML; no `next` package left; JavaScript per page about 49 KB gzip smaller (measured once in the PR).
