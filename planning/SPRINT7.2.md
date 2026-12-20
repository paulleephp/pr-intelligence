# Sprint 7.2: faster page loads

Its own release, after Sprint 7 + 7.1 (user, 2026-12-20).

**Branch:** `sprint-7.2`, made from `main` after the 7.1 release (2026-12-20). Task PRs target it. Sprint 7 tasks that weren't finished keep their S7 IDs, and their PRs target `sprint-7.2` too.

## S7.2-T1. Cache the HTML pages at the CDN's edge (boba, S); added by the user, 2026-12-20
Hashed files are already served from the CDN's edge, but every page load still fetches its HTML from the server. A cache rule (Terraform) keeps the pages at the edge, and each deploy and rollback clears that cache, so visitors never get old pages. The brief is in the private notes (`private/HOSTING-AND-SECURITY.md`, S7.2-T1). The workflow changes go to the user to commit.

## S7.2-T2. Paths after the design CSS move (takoyaki, XS; kimchi for the test comment), after D24 merges; added by the user, 2026-12-20
D24 moves `design/`'s CSS files into `design/css/`. Fix the comments that point at them:
- **takoyaki:** `app/globals.css`, `layout.tsx`, `FilesToLookAt.tsx`, `loading/Sk.tsx`, `_lib/file-display.ts`, `_lib/surfaces.ts` and `_lib/severity.ts`.
- **kimchi:** the comment in `badge-colors.test.tsx`, committed onto the same branch.

Comments only, with no change in behaviour. `npm run check` passes.
