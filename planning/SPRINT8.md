# Sprint 8 (draft): AI assessment, then saved AI results

**On hold (user, 2026-12-22): the Sprint 8 AI work (S7-T1, S7-T3, D25, S7-T4, S7-T5) and its branch (e.g. `release-0.8.0`) wait until the user decides what to do with the rest of the AI eval (S7-T16 Parts 2 and 3).** Nothing AI goes into `release-0.7.2` meanwhile, except the ai-eval scripts (#203). **D25 lifted (user, 2026-12-23): galbi starts the "Ask Claude" design now, on `release-0.8.0` (made from `release-0.7.2` on 2026-12-23).** The rest stays on hold.

**First: the AI work moved from Sprint 7 (user, 2026-12-18).** S7-T16 said go (user, 2026-12-22): S7-T1 to S7-T5 go ahead; S7-T27 and D21 stay on hold. Their IDs stay S7-T*; the specs and briefs stay in `SPRINT7.md` and `SPRINT7-TASKS.md`. Saved AI results (below) come after.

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

## S8-R1. Research: hosting options — **dropped (user, 2026-12-20): the app stays on our own server**; brief and decision in `private/HOSTING-AND-SECURITY.md` (gitignored)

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
