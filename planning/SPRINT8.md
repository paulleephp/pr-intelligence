# Sprint 8 (draft): AI assessment, then saved AI results

**On hold (user, 2026-12-22): the Sprint 8 AI work (S7-T1, S7-T3, D25, S7-T4, S7-T5) and its branch (e.g. `release-0.8.0`) wait until the user decides what to do with the rest of the AI eval (S7-T16 Parts 2 and 3).** Nothing AI goes into `release-0.7.2` meanwhile, except the ai-eval scripts (#203). **D25 lifted (user, 2026-12-23): galbi starts the "Ask Claude" design now, on `release-0.8.0` (made from `release-0.7.2` on 2026-12-23).** **Hold lifted (user, 2026-12-26): Part 2 is enough. Everything ships with Ask Claude in v0.8, with no Part 3 first.** **Dropped (user, 2026-12-26): "Get an AI review" (S7-T27, D21) and Part 3**: Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste. Ask Claude is the only AI feature in v0.8. **Prompt 6 ships (user, 2026-12-26):** more prompt tweaking isn't expected to change much; no prompt 7. **These are v0.8 work (user, 2026-12-26):** PRs target `release-0.8.0`; they start after v0.7.2 ships and `release-0.8.0` is brought up to date. Then S7-T1, S7-T3, S7-T4 (from D25), S7-T5.

**First: the AI work moved from Sprint 7 (user, 2026-12-18).** S7-T16 said go (user, 2026-12-22): S7-T1 to S7-T5 go ahead; S7-T27 and D21 were on hold until Part 3; both were dropped with Part 3 (user, 2026-12-26). Their IDs stay S7-T*; the specs and briefs stay in `SPRINT7.md` and `SPRINT7-TASKS.md`. Saved AI results (below) come after.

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

## "Ask Claude" in v0.8: scope decided by the user, 2026-12-28 (supersedes S7-T1, S7-T3 and S7-T4 in `SPRINT7-TASKS.md` where they disagree)
Starts after S8-C1 (#277) merges, so everything uses the new IDs.
- **Payload = Part 2's message with prompt 6** (`scripts/ai-eval/part2/`, S7.2-T19): one message per PR, the flagged lines marked without our rule's claim, severity or message; ±5 lines of context; the whole JS/TS patch when the PR's non-test JS/TS patches total at most 20,000 characters, otherwise merged snippets plus `changedFiles` and `otherFiles`; the PR's title and description (cut to 1,000 characters, secret-scanned). Move the shared parts from `scripts/ai-eval/part2/` into `lib/llm/` rather than copying them.
- **At most 3 findings per rule** (user, 2026-12-28; Part 2 had 5 per area), spread across files.
- **Eligible rules: every code rule except the secrets rule**: R02, R06, R07, R09, R10 and R11–R17. R03 (secrets) is never sent, and a file with an R03 finding sends nothing. Rules with no line to show (R01, R04, R05, R08) aren't sent. The rule that no possible key is sent stays: every snippet and the description go through the secret scan, and a match drops that finding (or the description).
- **Still excluded:** private repositories, test and fixture files, and migration, schema, `.env*` and production-config paths.
- **Size: over 50 KB is rejected** (user, 2026-12-28): the prompt is measured in UTF-8 bytes; over 50,000 → "too large", no Ask, copy or download. No trimming to fit. Part 2's largest message was about 35 KB, so real PRs fit. This replaces the 30 KB copy limit.
- **Link or paste:** a prompt up to about 14,000 characters goes in the Claude link (`q=`); longer ones open Claude empty and the visitor pastes (D25). About half of Part 2's messages were over 14,000.
- S7-T1 builds the eligibility and the message, S7-T3 serves it, S7-T4 builds D25's section; the briefs are rewritten from this note before each starts.

## S8-R1. Research: hosting options — **dropped (user, 2026-12-20): the app stays on our own server**; brief and decision in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S8-C1. Renumber the rules R01 to R17 (boba, then kimchi; S–M) — **next, before the "Ask Claude" tasks (user, 2026-12-28)**: all rules are in; after v0.7.4 ships and `main` is merged into `release-0.8.0`; added by the user, 2026-12-12
**Why (user, 2026-12-12):** with eight IDs retired (R003, R004, R005, R006, R009, R011, R017, R018), the numbering has many gaps. Two-digit IDs start a new series, so a new ID can never be confused with an old three-digit one; this replaces "retired IDs are never reused" (`docs/DESIGN-DECISIONS.md`). **Now (user, 2026-12-28):** every planned rule is merged and R019–R025 haven't shipped, so visitors see the new IDs once; S7-T1's eligibility list is then written with the new IDs.
**Mapping (current order kept; the user can reorder before it starts):**

| New | Old | Rule |
|-----|-----|------|
| R01 | R001 | Authentication files modified |
| R02 | R002 | Authentication check potentially removed |
| R03 | R007 | Secrets |
| R04 | R008 | Review size |
| R05 | R010 | Test files removed |
| R06 | R012 | Insecure crypto algorithm |
| R07 | R013 | Password hashing changed |
| R08 | R014 | Security-sensitive path modified |
| R09 | R015 | Unsafe navigation |
| R10 | R016 | Dangerous code execution or DOM sink |
| R11 | R019 | Hard-coded OAuth `state` or `nonce` |
| R12 | R020 | SQL built from strings |
| R13 | R021 | TLS certificate checks turned off |
| R14 | R022 | JWT not verified |
| R15 | R023 | `Math.random()` used for a secret |
| R16 | R024 | Auth check may fail open |
| R17 | R025 | CORS open to every site with credentials |

- **Code (boba):** `RISK_RULES` keys and every reference (messages, schemas, the landing samples, rule-eval expectations). The API's rule IDs change, so the frontend and Zod schemas change in the same PR. Test file names such as `rules.R007.*.test.ts` are renamed by kimchi. `docs/architecture.svg` names topics, not IDs, so it doesn't change.
- **Saved data keeps the old IDs (user, 2026-12-28):** the rule-eval case files and results, the saved AI-eval runs and ratings, and the private Hugging Face dataset aren't rewritten. Where a script compares saved data with today's findings, it maps old → new IDs through one table in code (not by editing the data).
- **One PR, no behaviour change:** same findings and severities before and after, checked with rule-eval (all cases unchanged apart from the IDs); only the IDs differ.
- **Tests (kimchi):** committed onto boba's PR branch, renaming test files and IDs.
**Docs (mochi, on merge):** `docs/RULES.md` (with the old → new table for anyone following earlier links or reading saved data), `docs/DESIGN-DECISIONS.md`, `docs/KNOWN-LIMITATIONS.md`, `docs/FEATURES.md`, TESTING.md, CODER.md, and open briefs that name rule IDs (the AI tasks).

## S8-C2. Six new JS/TS rules from the OWASP Top 10 gaps (boba, one PR per rule, in order; tests kimchi); asked by the user, 2026-12-25 (briefed as S7.2-T23, moved to v0.8 by the user) — **severities accepted as proposed (user, 2026-12-26)**. #264 passes re-check after the first conflict fix (272c2ef, 2026-12-27). PRs: #263 R020, #264 R021, #265 R022 (only a JWT verify call clears `decode(`; user, 2026-12-26), #266 R024 (its gate also counts `jwt.verify(`, not R002's list; user, 2026-12-26), #267 R023, #268 R025. All seven rule PRs (with #243) touch the same lines: merge one at a time; after each, boba fixes the lib half and kimchi the shared test files, then banh-mi re-checks.
PRs target `release-0.8.0`, branches `release-0.8.0-s8-c2-r0NN`. If S8-C1 (renumbering) is scheduled first, these IDs follow its new series; otherwise S8-C1 renumbers them along with the rest.
**Why:** comparing our rules with the OWASP Top 10:2025 showed gaps that a line-based JS/TS rule can fill. Each follows R019's pattern: a narrow match on an added line, plus a context condition where needed to keep false positives down; one finding per file through `firstUse` unless noted. **Severities are proposed, waiting for the user.** IDs continue after R019; retired IDs are never reused.
| ID | Rule | OWASP | Proposed severity |
|----|------|-------|-------------------|
| R020 | SQL built from strings: a template literal with `${…}` or `+` concatenation inside a call to `query(`, `execute(`, `raw(`, `$queryRawUnsafe(` or similar, where the string starts with a SQL keyword (`SELECT`, `INSERT`, `UPDATE`, `DELETE`). Tagged templates (`sql\`…\``, `Prisma.sql`) and placeholders (`?`, `$1`) aren't flagged | A05 Injection, CWE-89 | high |
| R021 | TLS verification off: `rejectUnauthorized: false`, `NODE_TLS_REJECT_UNAUTHORIZED` set to `'0'`, `strictSSL: false`, `insecure: true` on an HTTPS agent | A04, CWE-295 | high |
| R022 | JWT not verified: `jwt.decode(` (jsonwebtoken) on a line or file with no `verify(`; `algorithms` containing `'none'`; `ignoreExpiration: true` | A07, CWE-347 | high |
| R023 | `Math.random()` for something secret: on a line whose name or key says token, secret, nonce, password, otp, salt, key, session or id-for-auth | A04, CWE-338 | medium |
| R024 | Fail-open around auth: in a file that matches R002's check patterns, a `catch` block that returns `true`, calls `next()` or is empty | A10, CWE-636 | high |
| R025 | Open CORS with credentials: `origin: '*'` or `origin: true` with `credentials: true` (same line or same `cors(` call in the hunk); `Access-Control-Allow-Origin` set from the request's `Origin` header | A01, CWE-942 | medium |
- Order: R020, R021, R022, R024, R023, R025 (most useful first). Each PR adds its rule everywhere rules are listed (rule table, CodeAnalysis, aggregator; not `docs/architecture.svg`, which S8-C5 updates once, user 2026-12-27), with hand checks like #243's.
- Not sent to AI (Part 2 / "Ask Claude") unless the user decides otherwise.
- Every PR description: no outside repos. mochi adds RULES.md (with its OWASP and CWE columns) and KNOWN-LIMITATIONS at each merge.
**Tests (kimchi), per rule:** flagged and not-flagged lines from the table (e.g. R020: `` query(`SELECT * FROM t WHERE id = ${id}`) `` flagged, `` sql`SELECT … ${id}` `` and `query('SELECT … WHERE id = ?', [id])` not; R023: `const token = Math.random().toString(36)` flagged, `const jitter = Math.random() * 100` not), one finding per file, and a rule-eval case.

## S8-C3. New rule R019: hard-coded OAuth `state` or `nonce` (boba; tests kimchi); asked by the user, 2026-12-25 (briefed as S7.2-T22) — **postponed for research (user, 2026-12-25); #243 rebased onto `release-0.8.0` and kept a draft (user, 2026-12-26)**; passes re-check with tests at 48a2d39 (banh-mi, 2026-12-26): rule-eval cases now 63–65, R019 skipped in test and fixture files (S7.2-T24). **Research done; ship it (user, 2026-12-26).** boba's count over the 55 saved eval PRs (376 non-test JS/TS files; auth-leaning, which favours R019; the 235 S8-C4 PRs hold only test files): 2 hits, 1 right (production code building the login URL with a fixed `state` and `nonce`), 1 matched correctly but in a Playwright end-to-end test (`playwright/*.e2e.ts`), which isn't a test path. Looser forms (objects, split lines) added nothing outside test files. `.e2e.` files and `playwright/` folders stay non-test paths (user, 2026-12-26): that hit goes in KNOWN-LIMITATIONS. **Merged (#243, 2026-12-27);** RULES.md and KNOWN-LIMITATIONS updated.
The user wants more research before it ships. Its rule-eval cases are 57–59 on the draft; S7.2-T24 used 60–62, so check numbering on rebase. #243 is a draft (code and kimchi's tests at 5a640a7 on `release-0.7.2-s7.2-t22`); rebase it onto `release-0.8.0` when the work resumes. Research input: kimchi's gaps (a URL built over several lines, object forms such as `URLSearchParams({ state: 'x' })`, percent-escaped values), and PKCE, which makes a fixed `state` matter less and which one line can't show.
**Why:** found through Part 2 case #21: an added line built the login URL with fixed values, `` `${getAPIURL()}/users/login/?client_id=${oidClientID}&state=fj8o3n7bdy1op5&nonce=13sfaed52le09&redirect_uri=${redirectURL}` ``. A fixed `state` removes OAuth's login-CSRF protection and a fixed `nonce` removes OpenID Connect's replay protection. Neither the label nor Claude caught it. **ID:** R019, since R017 is retired and IDs are never reused.
- **Flag** an added JS/TS line with `state=` or `nonce=` followed by a literal value (letters, digits, `-`, `_`; not `${…}`, not a variable), **only when the same line also has** `client_id=`, `redirect_uri=` or `response_type=`. Without that condition `?state=open` (GitHub's issues API) and UI `state=` values would be flagged.
- One finding per file, at the first matching line, like R012, R013 and R016.
- **Severity: medium (user, 2026-12-25).** OWASP calls a fixed `state` or `nonce` a CSRF flaw but leaves severity to the case; a comparable advisory (OAuth client without a `state` check) is rated moderate. It lets an attacker log a victim into the attacker's account, but isn't a direct bypass like a removed check (High).
- Add R019 everywhere rules are listed (rule table, risk scoring, Part 2 areas if it's added there).
- **Known limitations** (mochi adds to KNOWN-LIMITATIONS.md at merge): `state` or `nonce` set in an object (`{ state: 'abc', client_id }`), a URL built over several lines, and a literal generated elsewhere at build time aren't caught.
**Tests (kimchi):** the case's line → flagged; `state=${crypto.randomUUID()}` → not flagged; `?state=open&per_page=100` → not flagged; `nonce=abc` with `response_type=code` → flagged; one finding per file with two matching lines. A rule-eval case too.
**PR description:** don't name the outside repo or its PR (AGENTS.md).
- **Code passes review (banh-mi, edbb87d, 2026-12-25)**, with R019 to be added to `docs/architecture.svg`'s code-rule list; kimchi's tests next. Extra known limitations for mochi at merge: `&amp;state=` in HTML-escaped strings; a `URLSearchParams` string without `?` or `&` before `state`; object forms such as `URLSearchParams({ state: 'x' })`; the OAuth parameter and the fixed value on different lines; a value with a percent-escape (`&state=abc%20def`). `&State=` isn't a gap: OAuth parameter names are case-sensitive. **Passes review with tests (banh-mi, 5a640a7, 2026-12-25)**, rule-eval cases 57–59; merge on green CI. R019 isn't in Part 2's sent rules (`SENT_RULES`, `areas.ts`); whether to add it is the user's call.

## S8-C4. Eval: R007 in test and fixture files (boba; with kimchi's rule-eval); asked by the user, 2026-12-25 — **done: #262 merged (user, 2026-12-27)**
Follow-up to S7.2-T24, which made R007 check only the known token formats in test and fixture files and skip secret-sounding names there. The user wants both halves checked with data before they're trusted.
- **Token formats in tests:** over the saved eval PRs and a sample of public JS/TS PRs that change test and fixture files, count R007 token-format findings in tests and label each real, fake-but-realistic (e.g. `AKIA` + 16 chars in a unit test) or clearly fake (`ghp_xxxx`). Question: is the noise acceptable, or do fakes need a filter (e.g. well-known example keys such as AWS's `AKIAIOSFODNN7EXAMPLE`, repeated characters)?
- **Secret-sounding names in tests:** run the skipped half on the same files without acting on it, and label what it would have found. Question: do real credentials hide behind names in tests often enough to bring it back, perhaps only for fixtures and recorded responses, or only for values that look random?
- boba's expectation: JWTs (`eyJ….eyJ…`) are the value rule most likely to fire on real test fixtures (sample tokens in auth tests).
- Output: counts and labels in `planning/` (no outside repo names in PRs), and a recommendation for the user. The data stays private like the rest of the eval data (Hugging Face).

**Done: #262 (boba, 2026-12-26). Results:**
- **Data:** the 55 saved eval PRs plus 235 recent merged human PRs from 20 public JS/TS repos (auth-heavy apps and SDKs): 268 PRs with JS/TS test or fixture files, 1,561 test files, 92,991 added lines. Every added line was scanned, not just each file's first finding. Repo list, patches and labels stay private (`scripts/ai-eval/data/r007-*`, uploaded to the Hugging Face dataset).
- **Token formats (reported in tests today):** 5 lines in 4 PRs (2 repos), all private keys: 2 clearly fake (a key header with a short `MII…` body), 3 fake but realistic (one complete EC private key added in 3 PRs, in a sign-in test; it looks like a vendor's published demo key, which the PR doesn't show; **the user decides real or fake**). No AWS, GitHub, Slack, Stripe or JWT tokens in any test file, so boba's JWT expectation didn't hold. Noise: 5 lines in 93k, 1.5% of PRs with tests.
- **Secret-sounding names (skipped in tests):** would have found 168 lines in 36 PRs (13% of PRs with tests; 70 files, 16 repos): 166 clearly fake (`secret`, `password`, `correctpass`, `client-secret`, …), 2 fake but realistic (a random-looking key for a test app started locally), 0 real. Mostly the generic-secret pattern (120), then password (39).
- **Recommendation (boba): keep both halves as they are.** Token formats in tests are rare and worth seeing; names would add about 0.6 findings per PR with tests, all dummies. Optional: skip a key header whose body is `...` or very short (drops the 2 clearly fake ones).
- **Caveats:** 0 real leaks in 268 PRs only bounds the rate below about 1.1% of PRs (95%). Merged PRs in maintained repos pass GitHub's push protection, which likely blocks real token formats before merge, so this undercounts leaks in general but matches what reviewers here see.
- **Labels:** boba labelled 170 lines, the user 3. **The EC key is real but not in use, so harmless (user, 2026-12-26):** a vendor test credential reused across about 10 of their test files. Token formats: 5 lines = 3 real (that key, in 3 PRs) + 2 clearly fake. Recommendation unchanged: keep both halves.
- **The user's view:** few or no secrets turning up means people aren't committing them; no need to hunt for real leaks to justify the rule.
- **Data uploaded** to the private Hugging Face dataset (user, 2026-12-26), with each private key's body redacted (`...[REDACTED]...`) first: the saved S8-C4 data holds no key text.

## S8-C5. Diagram: the code-rules box in `docs/architecture.svg` (boba; XS); asked by the user, 2026-12-27
Rule PRs don't touch the diagram (user, 2026-12-27; #263–#268 had svg commits undone). Once R020–R025 have all merged, update the code-rules box in `docs/architecture.svg` in one PR: add R020, R021, R022, R023, R024 and R025 (R019 is already in it, from #243). Keep the box readable at its current size. **Changed by the user (2026-12-27):** the box names what the rules cover instead of IDs ("auth · crypto · tokens · TLS" / "injection · unsafe sinks · CORS"); **Widened with the user's OK (2026-12-27):** the whole diagram matches the rules in use. All three rule boxes say what they cover: path rules (auth files, security paths, test files removed) and "Secrets and size (JS/TS)" (R007, R008) replace stale lists that named retired rules; the statistics box mentions other files to review and the 300-file limit (was 3,000). **Done:** #269 merged (user, 2026-12-27).

## S8-D1. Home page: "Why PR Intelligence" section (galbi designs D31, then takoyaki; mochi words the copy with the user); queued by the user, 2026-12-25 — **design merged (D31, #276, 2026-12-28); build in review (#278); ships in v0.8 with "Ask Claude"**
Where PR Intelligence differs from LLM review bots. Four short points in one band on the home page (user, 2026-12-28). Competitors aren't named (user, 2026-12-28).
**Draft copy (mochi; the user settles it in D31's review):**
- **Same PR, same findings.** Fixed rules, not a model: each finding names its rule, and its line when it's in the code, and a rerun gives the same answer (user, 2026-12-28: path and size findings have no line).
- **Nothing to install.** Paste a public PR URL (user, 2026-12-28: not "any"; PRs over 300 files are refused). No app on your repository, no sign-in. (Review bots install an app on a repository you control; the user confirmed this framing, 2026-12-28.)
- **Nothing goes to an AI unless you choose to ask Claude.** The analysis is all rules. "Ask Claude" gives you a prompt to send from your own Claude; anything that looks like a secret is left out (user, 2026-12-28: the detectors can't promise every secret; two-line heading is fine).
- **Rules tied to OWASP categories.** (user, 2026-12-28: "Make it honest"; was "Checks map to the OWASP Top 10", which claimed coverage we don't have) Each security rule names the OWASP category it relates to. "See the rules" opens `docs/RULES.md` in a new tab. No Top 10 coverage claim (user, 2026-12-28). Placed after the machines and before "Sample analysis" ("How it works" stays last) (user, 2026-12-28).
- **Left out on purpose:** the Part 2 figure ("runs agreed on 33 of 34") is about the LLM eval, not the product.
**Design (galbi, D31):** a section in `design/landing.html`, placed after the machines and before "Sample analysis", with "How it works" last (the user, in D31's review, 2026-12-28). Four points, each a short heading and one line; desktop and mobile. galbi may tighten the wording to fit; changes go back to mochi for the user.
**Also:** "How it works" step 2 ends "No AI involved." Once "Ask Claude" ships that's still true of the analysis; S7-T4 proposes any change to it, not D31.
**Build (takoyaki, after D31 merges):** the home page is prerendered (`scripts/prerender.mts`), so the section is static markup with no client code. **Tests (kimchi):** the section renders in the prerendered home page with its four headings.

