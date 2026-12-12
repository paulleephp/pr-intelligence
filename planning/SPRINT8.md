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

## S8-R1. Research: hosting on Vercel's free tier instead of our VPS (mochi + boba, S) — added by the user, 2026-12-12 ("table vercel as research task for next sprint")
**Why:** Vercel's free (Hobby) tier may be a better deal than the VPS: no server upkeep, each request isolated (a slow analysis can't block others), a CDN and preview deploys. Research only: no move without the user's decision.
**Find out (check current limits on Vercel's pricing and docs pages, with dates):**
- Hobby terms: non-commercial use only; does prrev.you qualify, and what changes if it ever earns money?
- Limits that matter to us: function run time, memory, invocations, bandwidth, build minutes; would a 300-file analysis fit?
- What breaks on serverless, and the fix for each: the per-visitor rate limit and the overall GitHub budget (S7-T20) are kept in memory, which instances don't share (shared store such as Upstash Redis?); usage metrics (M1) use SQLite on our disk (hosted database instead?); security headers and CSP (S7-T19, S7-T14) move to `vercel.json`; the deploy workflow, `/health` and the release check (S7-T11).
- Cost today (VPS per month) against cost on Vercel plus any outside services.
**Output:** a short comparison for the user with a recommendation (stay, move, or move later), and what each option means for tasks already done or planned. Decision recorded in `docs/DESIGN-DECISIONS.md`.
