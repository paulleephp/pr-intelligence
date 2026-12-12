# Frontend without Next.js: Vite (plan, not scheduled)

**Status:** scheduled as **S7-T15** (user, 2026-12-06): after Sprint 7's prioritized tasks (S7-T6, S7-T9, S7-T7) and before S7-T14 (CSP) and S7-T4 (AI section), so later tasks no longer rely on Next.js. Sprint 6 already removed the Next.js *server* (S6-T17, `STATIC-FRONTEND.md`); this removes Next.js as the *build tool* and client runtime.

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

## Tasks (estimate 3–4 agent days)
| # | Work | Who | Size |
|---|------|-----|------|
| V1 | Vite client config, `index.html`, `main.tsx`, `entry-server.tsx`, prerender script; `npm run build` still makes `build/server.js` + `build/site/`. Hashed files move to `/assets/`: update `deploy/Caddyfile` (long-cache rule for `/assets/*`, drop the `/_next/image` 404) and `deploy/check-site.sh` (script path); the user runs `deploy/server-setup.sh` before that release | boba | 1 day |
| V2 | `npm run dev` as one Vite server with Hono middleware; remove `next.config.ts`, `next-env.d.ts`, `next typegen` from docs | boba | ½ day |
| V3 | `<img>` in the 8 `next/image` files, the `Avatar` helper, fonts as above, `cn()` where classes change | takoyaki | 1 day |
| V4 | Tests: drop the `next/image` mocks, Vitest setup; a test that the prerendered `index.html` contains the hero | kimchi | ½ day |
| V5 | Docs: AGENTS.md Tech Stack and Workspaces, CODER.md, README, STYLEGUIDE fonts, `docs/DESIGN-DECISIONS.md` | mochi | ½ day |

Order: V1 → V2 and V3 in parallel → V4 → V5. The user checks fonts, images and first paint at 375 and 1280 px before it merges.
**Acceptance:** same pages, same look; `index.html` has the full first screen as HTML; no `next` package left; JavaScript per page about 49 KB gzip smaller (measured once in the PR).
