# Sprint 8 (draft): saved AI results

User's draft, not scoped yet. Some lines predate the Claude-only decision (`docs/DESIGN-DECISIONS.md`): "different LLM" and "via which platform" no longer apply.

**Database tooling (user, 2026-11-30):** the Supabase database is managed with the Supabase MCP server (https://mcpservers.org/servers/supabase-mcp-server), used by agents for schema, migrations and queries during development. The app's own runtime client (recommended: Supabase JS client) is still a separate decision.

- So far the application can:
- fetch A PR from Github
- analyze diffs and identify deterministic risks
- identify potentially affected files and relevant tests with impact radius and LLM analysis for very specifc set of potentially risky patterns found
- Error recovery: if user cannot get the result they wanted with the api key and the platform they chose, they should be able to try with different LLM
- We finally need to save the LLM data so that if the user revits the page, they should be able to see the same data.
- we need to store when the AI analysis was done, via which platform
- user should have option to 'flush' ai data.
- if LLM data retrieval fails, we should show the error

**First in Sprint 8, before any AI work (user, 2026-12-18): D22 (galbi), then S8-L1 (takoyaki)**, the results grid without gaps. The masonry layout is approved; it moved here from Sprint 7.

## S8-L1. Results grid without gaps (takoyaki, S) — top priority in Sprint 8; was S7-T38; added by the user, 2026-12-18
**Depends on:** D22 merged (it changes D16's layout); #178 (S7-T9) merged.
From 1024 px, build D22's packed layout in the results page (today `PRResults.tsx` is a 2-column CSS grid, so each row is as tall as its taller card, and `lg:row-span-2` on Files by severity leaves a hole beside the shorter side). Below 1024 px, the one-column order from S7-T9 stays. The skeleton (`PRResultsSkeleton.tsx`) matches, so nothing jumps. If S7-T15 (Vite) has merged by then, the file names may differ; build on the current frontend.
**Tests (kimchi):** below 1024 px the section order is unchanged; from 1024 px the DOM order is the one D22 states (screen readers follow the DOM, not the columns).
**Acceptance:** matches D22; "Manual checks" note at 1024 and 1280 px with fixtures#14 and a PR with no findings: no hole under Project info or beside Files by severity.

## S8-R1. Research: hosting options — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S8-C1. Renumber the rules R01 to R10 (boba, then kimchi; S–M) — next sprint, after S7-T26 and S7-T23 merge; added by the user, 2026-12-12
**Why (user, 2026-12-12):** with eight IDs retired (R003, R004, R005, R006, R009, R011, R017, R018), the numbering has many gaps. Two-digit IDs start a new series, so a new ID can never be confused with an old three-digit one; this replaces "retired IDs are never reused" (`docs/DESIGN-DECISIONS.md`).
**Proposed mapping (current order kept; the user can reorder before it starts):**

| New | Old | Rule |
|-----|-----|------|
| R01 | R001 | Authentication files modified |
| R02 | R002 | Authentication check potentially removed |
| R03 | R007 | Secrets |
| R04 | R008 | Review size (S7-T26) |
| R05 | R010 | Test files removed |
| R06 | R012 | Insecure crypto algorithm |
| R07 | R013 | Password hashing changed |
| R08 | R014 | Security-sensitive path modified |
| R09 | R015 | Unsafe navigation |
| R10 | R016 | Dangerous code execution or DOM sink |

- **Code (boba):** `RISK_RULES` keys and every reference (about 360 in 56 files today, including messages, schemas, fixtures and the landing samples). The API's rule IDs change, so the frontend and Zod schemas change in the same PR. Test file names such as `rules.R007.*.test.ts` are renamed by kimchi.
- **One PR, no behaviour change:** same findings and severities before and after, checked on a few saved PRs; only the IDs differ.
- **Tests (kimchi):** committed onto boba's PR branch (the default since 2026-12-15), renaming test files and IDs.
**Docs (mochi, on merge):** `docs/RULES.md` (with an old → new table for anyone following earlier links), `docs/DESIGN-DECISIONS.md`, `docs/KNOWN-LIMITATIONS.md`, `docs/FEATURES.md`, TESTING.md, CODER.md, and open briefs that name rule IDs (the AI tasks, S7-T27).
