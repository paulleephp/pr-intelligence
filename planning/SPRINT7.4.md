# Release 0.7.4

A small layout release, made from `staging` (user, 2026-12-27).

**Branch:** `release-0.7.4`, cut on 2026-12-27 from `origin/staging` at `287564e` (v0.7.3 plus #270). Task branches are `release-0.7.4-<task id>`, and their PRs target `release-0.7.4`. Already on it: #270. Merged: #271 (`scripts/e2e.mjs` runs Playwright without `pnpm exec`, so Ctrl+C frees port 3210).

## S7.4-T1. Results grid: Files by type goes in the shorter column, measured in the browser (galbi designs D30, then takoyaki; tests kimchi; S); asked by the user, 2026-12-27 — **merged (#273, 2026-12-27)**; the skeleton's placement is open with the user
**Why (user, 2026-12-27):** since #232, #240 and #248 (2026-12-25) the findings cards are taller. With fixture #14 at 1024 px, Files by type ends the left column, which was already the taller one, and the right column ends 270 px short when the most it may be short is 207 px (the card plus the gap). `e2e/results-columns.spec.ts:65` now fails in Chromium. S7.2-T8's fixed rule (Files by type goes left when Files by severity is shown, "no masonry and no height measuring", #213) can't keep up with the card heights. **The user reverses it:** from 1024 px, Files by type goes in whichever column is shorter without it, measured in the browser ("true masonry").

**The rule:**
- From 1024 px, measure each column's height without Files by type and put Files by type at the end of the shorter one. On a tie it goes in the right column.
- **Measure again** when the column contents change size: fonts loading, the window crossing a width, or a card growing, such as a `<details>` opened in Risk indicators. Use a `ResizeObserver` on the two columns, not a timer or polling.
- **No flicker:** decide before the first paint (`useLayoutEffect`). After that, move Files by type only when the measured heights really change, not back and forth while the columns settle. Moving it must not change the scroll position.
- **Keep the S7.2-T8 approach to placement:** Files by type is rendered once per place, with the copy that isn't used hidden with `display: none`, so screen readers and Tab follow the screen. No CSS `order`, grid placement or absolute positioning. Only one copy is ever shown.
- **Below 1024 px nothing changes:** one column in the D16 order, Files by type last.
- **The prerendered pages** (home, 404) have no results grid, so they're unaffected. A result loaded without JavaScript isn't a case: the results need JS.
- **From D30 (galbi, #272):** measure each column down to its last card other than Files by type, so moving the card doesn't change the next measurement and nothing loops; round the heights (`Math.round`) before comparing. If the script hasn't run, the right copy shows.
- Keep the measuring in a small hook of its own (e.g. `app/components/_lib/use-shorter-column.ts`, beside `use-help-popup.ts`), and keep the choice itself (two heights in, a column out) in a plain function the tests can call without a browser.

**D30 (galbi, `design/` only):** update the prototype note in `design/grid-states.html` (and `analysis.html` if it says the same) to the new rule, with a sample that shows Files by type moving to the right column when the left one is taller. A small script in the prototype may do the measuring, as `design/sample.js` does for other states. banh-mi reviews it against this brief, and the user's merge approves the design.

**Build (takoyaki, after D30 merges):** `app/components/PRResults.tsx` and the new hook, from the merged prototype. **Files:** `app/components/PRResults.tsx`, the hook; no schema or API change.

**Tests (kimchi):**
- `e2e/results-columns.spec.ts`: the check at line 65 ("balances the columns as well as moving Files by type can") stays as is, and should pass under the new rule for #14 and #1 at 1024 and 1280 px. Update its comments and the file header, which still cite S7.2-T8's fixed rule.
- The last test ("#14 at 1280 px puts Files by type under Risk indicators") hard-codes the old rule. Change it to check that Files by type is in the column that is shorter without it.
- Add a unit test for the choice function: left shorter, right shorter, a tie (right).
- One run of `pnpm run e2e` for the changed spec, watched for hangs (AGENTS.md).

**Built (#273, takoyaki, 2026-12-27), decisions beyond the brief:** `shorterColumn(left, right)` is exported from the hook as the plain function, with `MOVING_CARD_ATTR` marking the copies the measuring skips; `ResultsColumn` and `ShorterColumnState` live in `types/ui/components.ts`. No `matchMedia` listener: crossing 1024 px resizes the columns, so the `ResizeObserver` catches it; below 1024 px the last choice is kept and has no effect. The scroll position relies on the browser's scroll anchoring (a manual check). Both Files by type copies are now always rendered, even with no findings. Not changed: `PRResultsSkeleton.tsx` keeps the old fixed placement (open for the user, with `design/loading.html`).
**Out of scope:** other cards moving, any change below 1024 px, and new cards.
**Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit`, the test suite and one `pnpm run e2e` run pass; `results-columns.spec.ts` passes in Chromium.
**Manual checks (user):** on a PR with many findings (e.g. fixture #14) and one with none (#1), at 1024 and 1280 px: Files by type ends the shorter column, nothing jumps after the page has loaded, and dragging the window across 1024 px or opening a finding's details in Risk indicators moves it at most once. Tab order follows what's on screen.
**Docs (mochi):** done with this brief (`STYLEGUIDE.md`; the results grid moved there from DESIGN-DECISIONS on 2026-12-28).
