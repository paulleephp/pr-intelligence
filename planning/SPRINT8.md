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

## "Ask Claude" in v0.8: scope decided by the user, 2026-12-28
These briefs replace S7-T1, S7-T3 and S7-T4 in `SPRINT7-TASKS.md` and the spec in `SPRINT7.md`; where they disagree, this section wins. Task IDs stay S7-T*. Rule IDs are the new ones (S8-C1).

**What the visitor gets:** "Ask Claude" copies a prompt built from this PR and opens Claude on the web (claude.ai, new tab) with it filled in; the visitor sends it on their own Claude plan and reads the answer there. No API key, no call to Anthropic from our page or server, no verdicts in our page.

**The message = AI eval Part 2's, with prompt 6** (`scripts/ai-eval/part2/`, tested on 30 PRs):
- One message per PR: our instructions, then JSON with the PR's title and description (cut to 1,000 characters, secret-scanned, left out when empty) and the marked lines grouped by area. A marked line names its area, never our rule, condition, severity or message.
- Snippets: ±5 diff lines around each marked line, reaching into neighbouring hunks, excerpts of one file merged. When the PR's non-test JS/TS patches total at most 20,000 characters, each sent file's whole patch goes instead. Plus the list of the PR's JS/TS files and, as context only, added auth-pattern lines from other files.
- **At most 3 findings per rule** (user; Part 2 had 5 per area), spread across files.
- **Eligible:** every code rule except secrets: R02, R06, R07, R09, R10, R11–R17. Not sent: R03 (secrets; a file with an R03 finding sends nothing; since S8-C12 that means a token format, while name-based secrets are dropped line by line), and rules with no line (R01, R04, R05, R08).
- **Never sent:** private repositories; test and fixture files; migration, `.env*` and production-config paths (no schema exclusion: real schema files aren't JS/TS, and JS/TS schemas aren't secrets; user, 2026-12-28); anything the secret detectors match (the finding, or the description, is dropped, never redacted). Comment lines are scanned as sent.
- **Size:** measured in UTF-8 bytes; **over 50,000 the prompt is rejected as too large** (user), with no trimming. Up to about 14,000 characters it goes in the Claude link (`q=`); longer prompts open Claude empty and the visitor pastes from the clipboard.
- **Answer in plain text (user, 2026-12-28):** a person reads the answer, so the app's prompt asks for plain text, not JSON: per finding its id, file and line, one of the four verdicts (confirmed, likely harmless, worse than the rule, unclear from the diff) and a short explanation. Only the answer-format block (`ANSWER_FORMAT` in `lib/llm/prompt.ts`) changes, and the app's prompt becomes version 7; the judging instructions stay as in prompt 6. The eval keeps prompt 6 and JSON, since a script scores it. Done in S7-T3.

### S7-T1. Eligibility and message builder (boba, M; tests kimchi) — **merged (#281, 2026-12-28)**
- Move what Part 2 and the app share from `scripts/ai-eval/` into `lib/llm/` (eligibility, areas, snippet excerpts, whole patch, other files, prompt, message), and have `scripts/ai-eval/` import it from there (scripts may import lib, never the reverse). Part 2's tests keep passing; the eval keeps its own settings (5 per area, its prompt versions).
- `lib/llm/eligibility.ts`: every rule in `RISK_RULES` → `{ outcome, reason }` for the UI, with outcomes `sent`, `excluded-security`, `deterministic`, `excluded-file`, `excluded-test`, `possible-secret`, plus `not-sent-limit` for a finding over the 3-per-rule cap. Areas for the new rules: R11 "OAuth login (state and nonce)", R14 "token verification (JWT)", R16 "error handling around auth checks" (user, 2026-12-28; R02 keeps "authentication and authorization", as in the eval); R12 database queries; R13 TLS and certificates; R15 randomness for secrets; R17 cross-origin access (CORS).
- `buildAskClaude(pr, files, findings, repoIsPrivate)`, pure: applies the rules above in order and returns `{ prompt, promptBytes, promptChars, findings: [{ id, outcome, reason }] }`, or a reason (`private-repo`, `nothing-eligible`, `too-large`).
- **Preview in the analysis response:** `askClaude: { available, reason?, findings: [{ id, outcome, reason }], promptBytes, promptChars }`, no prompt text and no snippets. The limits (3 per rule, 50,000 bytes, 14,000 characters, 1,000-character description) live in `lib/llm/constants.ts`.
- Private flag from `base.repo.private` in the `pulls.get` the analysis already makes.
- **Acceptance:** a fixture per outcome; the 50,000-byte boundary (at, one over, a multi-byte case); a fourth finding of one rule is `not-sent-limit`; nothing from a file with an R03 finding or from a test file reaches the prompt; a secret in a comment line inside an excerpt drops the finding; the preview never holds code.

**Built as #281 (boba, 2026-12-28), decisions beyond the brief:** the instructions live in `lib/llm/prompt.ts` with the answer format as its own block (`ANSWER_FORMAT`); the app's text drops Part 2's "at most 5 per area" clause (Claude never sees rules), both are prompt 6. A file with an R03 finding sends nothing at all, not even its name in the file list. A finding whose line isn't in GitHub's patch is `excluded-file` ("Its line isn't in the patch GitHub sent."). A private repo returns no per-finding outcomes. `promptBytes`/`promptChars` are present only when a prompt was built (also for too-large). A title that may hold a secret is left out. The sent-text secret scan includes comment lines (`hasAnySecret`); R03 itself still skips comments. UI reasons live in `lib/llm/eligibility.ts` and should match D33's wording. After review (829e3e7): on the "Ask Claude" path any line over 300 characters counts as a possible secret (the detectors read only the first 300), so a description written as one long paragraph is dropped (accepted for v0.8, user, 2026-12-28; scanning long lines in overlapping pieces is a later option); hunk headers are sent as line numbers only, without the source text GitHub puts after `@@`, in the eval's messages too. No schema-path exclusion (user, 2026-12-28); `*.config.*` and `.*rc` files are left out.

### S7-T3. Prompt route (boba, S; after S7-T1 merges) — **merged (#285, 2026-12-29)**
- `GET /api/pr/ask-claude?url=<PR URL>` re-fetches the PR and builds the prompt on our server with S7-T1, so every exclusion and the secret scan run before any code reaches the browser. Private, nothing eligible or over 50 KB → 400 with the reason. Otherwise `{ prompt, promptBytes, promptChars, promptVersion }`.
- **`line-not-found` outcome (user, 2026-12-28):** a finding whose line "Ask Claude" can't locate in the patch gets its own outcome, `line-not-found` (label "Line not found in the diff"), instead of `excluded-file`. It fires only on a mismatch between the engine's and "Ask Claude"'s reading of the same patch (a safety net); GitHub leaving a patch out can't cause it, since the rules then find nothing there. Reason sentence: "We couldn't find its line in the patch GitHub sent." (user, 2026-12-28) Add it to the enum (`lib/types/llm/ask-claude.ts`, `lib/schemas/ask-claude.ts`) and set it in `lib/llm/outcomes.ts`; kimchi updates the outcome tests.
- **Plain-text answer (prompt 7):** change the app's `ANSWER_FORMAT` to the plain-text answer above; the eval keeps prompt 6. The route returns `promptVersion: '7'`. Tests: the app prompt asks for plain text and never says "JSON"; the eval prompt is unchanged.
- Same per-visitor limit and 300-file limit as the other routes; `Cache-Control: no-store`; added to `lib/api.ts`'s allowlist with a Zod schema.
- **Acceptance:** private → 400 before the prompt is built; over 50 KB → 400; the response holds nothing S7-T1 dropped.

**Decisions in #285 (boba, 2026-12-28), beyond the brief:** prompt versions are one table, `PROMPT_VERSIONS = { json: '6', 'plain-text': '7' }`, picked by a required `answerFormat` option (eval: json; app: plain-text). A private repo is refused right after the metadata call, before files are fetched; the 300-file check comes next. Refusals are 400 `{ error, reason }` with sentences in `ASK_CLAUDE_REFUSALS` (`lib/llm/constants.ts`). The UI's limits (`MAX_FINDINGS_PER_RULE`, `MAX_PROMPT_BYTES`, `MAX_LINK_CHARS`) live in `lib/shared/ask-claude-limits.ts`; `lib/llm/constants.ts` re-exports them.

### S7-T4. "Ask Claude" section (takoyaki, M; after D33 merges and S7-T3's types exist) — **merged with S7-T5's tests (#291, 2026-12-30)**
Build from D33 (D25 updated). Below the deterministic results, always shown: why it's offered, the findings that will be sent and the ones not sent, each with its reason; states for a private repo, nothing eligible and too large. "Ask Claude" fetches the prompt from S7-T3, copies it, and opens `https://claude.ai/new?q=` in a new tab with it, or without `q` and a "paste it into the new chat" line when it's over about 14,000 characters. "Copy for Claude" and "Download JSON" stay (D25). Beside the button: "Use Claude at your own risk." (user, 2026-12-28). No Claude Desktop link: with no app installed `claude://` does nothing or shows an error, and there is no Linux app (user, 2026-12-28). No Claude logo: the button names Claude in text only, with the new-tab icon (user, 2026-12-28; trademark). Nothing AI-related is in the prerendered HTML; clipboard and links only in event handlers.
- **Confirmation dialog (user, 2026-12-28; D33 #280):** "Ask Claude" opens a native `<dialog>` (`showModal()`, focus on Cancel, Esc or a click outside cancels). Only its "Open Claude" copies the prompt and opens Claude, so the clipboard and new tab run on that click. "Ask Claude" itself has no new-tab icon; "Open Claude" has it. The dialog says what is included and left out, and "Use Claude at your own risk."
- **Also:** "How it works" step 2 ends "No AI involved." The analysis is still all rules; propose wording to mochi only if the section makes it read wrong.
- **Manual checks (user):** the link opens claude.ai with the prompt filled in and not sent; a prompt over 14,000 characters opens Claude empty with the paste line.

### S7-T5. Tests (kimchi) — **merged in #291 (2026-12-30)**
S7-T1: every outcome, the cap, the boundaries and the exclusions above (security tests first). S7-T3: private, too large, nothing dropped leaks, the per-visitor limit. S7-T4: every state, the link choice at the 14,000-character line, copy content, and prerender without browser globals.

### D33. "Ask Claude" design refresh (galbi, S; before S7-T4) — merged (#280, 2026-12-28)
Update `design/ai-assessment.html` and `design/ai-states.html` to this scope: today's rules (the retired R009, R003 and R005 rows go), the not-sent reasons (secrets file, test file, possible secret, over the 3-per-rule cap, a rule with no line), the "too large (over 50 KB)" state in place of 30 KB. "Copy for Claude" and "Download JSON" stay, as in D25. Copy claims only what the tool does: "anything that looks like a secret is left out", not "never".

## S8-R1. Research: hosting options — **dropped (user, 2026-12-20): the app stays on our own server**; brief and decision in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S8-C1. Renumber the rules R01 to R17 (boba, then kimchi; S–M) — **merged (#277, 2026-12-28)**; docs updated; `design/` IDs in D32 (#279, merged); added by the user, 2026-12-12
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

## S8-D1. Home page: "Why PR Intelligence" section (galbi designs D31, then takoyaki; mochi words the copy with the user); queued by the user, 2026-12-25 — **done: design #276, build #278 (2026-12-28); ships in v0.8 with "Ask Claude"**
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

## S8-C6. Lint rule: the frontend never imports server-only code (takoyaki, XS; boba OKs the lib moves); asked by the user, 2026-12-28
**Why:** since Next.js went (S7-T15) nothing stops `app/` or `src/` importing server code; the only `noRestrictedImports` group in `biome.jsonc` blocks `scripts/`. If the frontend imported `lib/llm`, the prompt builder and the secret patterns would ship to the browser and lint and CI would pass. A lint rule only; no folder split for now (user).
- In `biome.jsonc`, a `noRestrictedImports` group scoped to `app/**` and `src/**` (an `overrides` entry with `includes`; test files exempt) blocking `@/lib/github`, `@/lib/llm`, `@/lib/diff`, `@/lib/rule-eval`, `@/lib/rate-limit`, `@/lib/visitor` and `@/lib/response`, with a message like "server-only code: the frontend gets it through the API response". Keep the existing `scripts/` group in force there too.
- Type-only imports are allowed if Biome supports it (`allowTypeImports` or similar); otherwise move `RiskRuleId`'s source type under `lib/types`.
- Move the two value imports out of the engine so the rule has no exceptions: `buildFindingId` (`lib/diff/util/finding-id`, used by `RiskIndicator.tsx`) and `PRFileStatus` (`lib/diff/constants/file`, used by `_lib/change-summary.ts`) go to shared code (e.g. `lib/types` or a `lib/shared/` file); the engine imports them from there. `lib/diff/` files are boba's: send boba the move for an OK before the PR.
- **Acceptance:** `pnpm run check` passes; a temporary `import … from '@/lib/llm/ask-claude'` in an app component fails lint (checked once, then removed; say so in the message to mochi, not the PR). No behaviour change; existing tests pass (kimchi moves test imports if any break).
- **Shared layer too (user, 2026-12-28):** the same group also applies to the code the frontend loads from `lib/`: `lib/shared/` (new: values both sides use), `lib/types/`, `lib/schemas/` except `rule-eval.ts`, `lib/url.ts` and `lib/api*.ts`, with relative-path patterns, so a shared file can never pull server code into the browser.
- Branch `release-0.8.0-s8-c6` from `origin/release-0.8.0`; PR into `release-0.8.0`. Parallel with S7-T3 (different files). **Merged (#282, 2026-12-28).**

## S8-C7. Close S8-C6's gaps (takoyaki lint, kimchi test; XS–S); asked by the user, 2026-12-28 (resolve, don't just note) — **merged (#283, 2026-12-29)**
1. **Root `types/`:** the frontend loads it (e.g. `@/types/diff/pattern`) and it has no rule. Add an override for `types/**` with the same `@/lib/…` and `**/lib/…` patterns as `lib/types`.
2. **Relative paths that step back in** (`../shared/../diff/core`): Biome globs don't normalise paths, so:
   - **Lint (takoyaki):** in every covered folder, block relative specifiers with a `..` after their start (e.g. `./**/../**`, `../**/../**`; check Biome's matcher handles them). Nobody needs such paths.
   - **Import-graph test (kimchi):** the real guarantee. Start from `app/` and `src/` (non-test files), resolve each value import (`@/` and relative; skip `import type`), follow every file reached, and fail if any lands in `lib/github`, `lib/llm`, `lib/diff`, `lib/rule-eval`, `lib/rate-limit`, `lib/visitor` or `lib/response`. It catches indirect paths, odd relative paths and forgotten folders, with no list of shared folders to keep. Keep it light (one pass, no bundler).
- **Acceptance:** `pnpm run check` and the new test pass; a temporary `'../shared/../diff/core'` import in `lib/shared` and a server import in `types/` each fail (lint or the test), checked once and removed (say so to mochi, not in the PR). Then CODER.md §15's "Not caught" line goes (mochi).
- One PR: takoyaki opens it (branch `release-0.8.0-s8-c7` from `origin/release-0.8.0`), then hands it to kimchi for the test. Parallel with S7-T3 (different files).


## S8-C8. Plain names for the route handlers (boba, XS); asked by boba with the user's OK, 2026-12-29 — **merged (#286, 2026-12-29)**
**Why:** `server/routes/pr.ts`, `analysis.ts`, `health.ts` and `ask-claude.ts` (from #285) still export `async function GET`, the Next.js route-handler name kept when #109 (S6-T17) moved to Hono. `server/app.ts` renames each on import (`import { GET as getPR }`), so the name does nothing.
- Give each handler a plain name (`prRoute`, `analysisRoute`, `healthRoute`, `askClaudeRoute`) and import those names in `server/app.ts`.
- Keep the signature (`(request: Request) => Promise<Response>`; `health` takes no argument): standard web types, no Hono dependency. No behaviour change.
- No test imports `GET` (server tests go through `app`), so no test edits are expected; if one breaks, kimchi fixes it on the branch.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit` and the server tests pass; `git grep 'function GET\|GET as'` under `server/` finds nothing.
- Branch `release-0.8.0-s8-c8` from `origin/release-0.8.0` once #285 is merged; PR into `release-0.8.0`. #285 stays as it is.

## S8-C9. R03: UI text under a secret-sounding name isn't a secret (boba, then kimchi; S); asked by the user, 2026-12-29 — **dropped (user, 2026-12-29): #288 closed unmerged; replaced by S8-C12** (R03 findings from token formats only)
**Why:** R03's name check flags UI text such as `PASSWORD_TOO_SHORT = 'Password must be at least 8 characters'` (rule-eval case `clean-password-message`), common in frontend code. R03 is critical, and a file with an R03 finding sends nothing to "Ask Claude". Both fixes apply to the **secret-sounding names** check only; the known token formats (private keys, `AKIA…`, `ghp_…`, JWTs, …) are unchanged.
1. **Skip values of two or more words:** a quoted value with a space between two non-space characters (`'Your password'`, `'Password must be…'`). A single word with spaces around it still counts.
2. **Skip names that end in a UI word:** a plain list (not a regex; `lib/diff/constants/secret/`), matched as the last word of the name in camelCase, `snake_case` or `SCREAMING_SNAKE`: `label`, `message`, `msg`, `placeholder`, `hint`, `error`, `title`, `text`, `description`, `tooltip`, `heading`, and the validation endings `too_short`, `too_long`, `required`, `invalid`, `mismatch`. `passwordLabel`, `PASSWORD_REQUIRED` and `api_key_hint` are skipped; `password`, `apiKey` and `JWT_SECRET` aren't.
- **"Ask Claude" keeps today's scan:** `hasAnySecret` (used by `lib/llm/secret-scan.ts`) must not take either skip, so nothing more reaches Claude than today. Only R03 findings change.
- **Rule-eval (boba):** `clean-password-message` no longer gets R03 (it keeps R01 until R01 is reworked). Add cases: a clean `passwordLabel: 'Your password'`, a clean `PASSWORD_REQUIRED = 'Password is required'`, and two that must still be flagged: `const dbPassword = 'S3cr3t!Pass'` and `const apiKeyMessage = 'sk_live_…'` (a token format still wins). Save before/after results under `scripts/rule-eval/results/`.
- **Docs (mochi):** RULES.md R03 and KNOWN-LIMITATIONS (new miss: a password with spaces in it, or under a name ending in a UI word; the UI-text false alarm goes). Send mochi the final word list.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit` and the tests pass; rule-eval R03 precision rises with no new miss; the "Ask Claude" secret-scan tests are unchanged and pass.
- **Tests (kimchi):** both skips, the three name casings, a token format inside a skipped name still flagged, and `hasAnySecret` unaffected.
- Branch `release-0.8.0-s8-c9` from `origin/release-0.8.0`; PR into `release-0.8.0`. Touches `lib/diff/secret.ts` and `lib/diff/constants/secret/`; no other open task does.

## S8-C10. R09: bare `location = …` from a value an attacker controls (boba, then kimchi; S); asked by the user, 2026-12-29 — **merged (#289, 2026-12-29)**; docs updated
**Why:** R09 matches only prefixed writes (`window.location = …`, `location.href = …`, `.assign()`/`.replace()`), so a bare `location = target` is missed (rule-eval case `bare-location-assignment`). Flagging every bare `location =` would misfire on the many local variables named `location` (a store, a city, geolocation), and R09 is high severity. So a bare write is flagged only when its value visibly comes from the URL or another source an attacker controls (user, 2026-12-29).
- **What counts:** an added line `location = <value>` at the start of a statement (not `==`, not `x.location =`, not `location.x =`, not an object key, not a declaration `let|var|const location =`), and the value isn't a safe target (reuse `UNSAFE_VALUE`).
- **Attacker-controlled sources:** `decodeURIComponent(` / `decodeURI(`; `location.hash`, `.search` or `.href` (bare or with a global prefix); `new URLSearchParams(…).get(` or `searchParams.get(`; `document.referrer`; `document.URL`; `window.name`. A plain list in `lib/diff/constants/`, with the patterns in `lib/diff/regex/navigation.ts`.
- **Where the source may be:** in the value on the same line, or one step back: the value is a bare identifier that an added or context line earlier in the same file's patch assigns from a source (`const target = decodeURIComponent(hash.slice(1))`, then `location = target`). No deeper tracing.
- Prefixed writes keep today's behaviour (any non-safe value). Same finding text, severity and one-finding-per-file rule as now.
- **Rule-eval (boba):** `bare-location-assignment` is now caught. Add cases: flagged, `location = new URLSearchParams(location.search).get('next')`; clean, `let location = getCity()` then `location = nearestStore(location)`; clean, a bare `location = target` where `target` comes from a function call that isn't a source. Save before/after results.
- **Docs (mochi):** RULES.md R09 and KNOWN-LIMITATIONS (the bare-write miss narrows to values that don't come from a listed source, or come from more than one step back). Send mochi the final source list.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit` and the tests pass; rule-eval R09 recall 100% with no new false alarm.
- **Tests (kimchi):** each source, same-line and one-step cases, the exclusions above, and prefixed writes unchanged.
- Branch `release-0.8.0-s8-c10` from `origin/release-0.8.0`; PR into `release-0.8.0`. Parallel with S8-C9 (different files); the rule-eval results folder is shared, so name the results files by task.

## S8-C11. tsconfig `@/*` matches Vite (boba, XS); found by banh-mi in #283's review, 2026-12-28; queued by the user, 2026-12-29 — **merged (#290, 2026-12-29)**
**Why:** `tsconfig.json` resolves `@/*` in `./*`, `./app/*`, `./lib/*` and `./types/*`, but Vite (`vite.config.mts`) maps `@` to the repo root only. So `@/llm/ask-claude` type-checks and lints, then fails `pnpm run build`.
- Set `"@/*": ["./*"]` in `tsconfig.json`. No import uses the extra roots today (checked 2026-12-29); if one turns up, change it to its full `@/lib/…` or `@/app/…` path.
- Check that `vite.server.config.mts` and `vitest.config.ts` agree (root only), and say so in the message to mochi.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit`, the tests and `pnpm run build` pass; a temporary `import … from '@/llm/ask-claude'` now fails `tsc` (checked once, then removed; say so to mochi, not in the PR).
- Branch `release-0.8.0-s8-c11` from `origin/release-0.8.0`, after S8-C10; PR into `release-0.8.0`. No test changes expected.

## S8-C12. R03: token formats only, and more of them (boba, then kimchi; S–M); decided by the user, 2026-12-29 — **merged (#292, 2026-12-30)**; docs updated
**Why:** R03's checks for secret-sounding names (named rules, the `*_secret` catch-all, the password, API key and SSH keywords) caused most of its false alarms, at critical severity; #291 itself was rated critical for the object key `'possible-secret': 'security'`. Decision in `docs/DESIGN-DECISIONS.md` ("R03 findings come from token formats only"). Replaces S8-C9 (#288, closed).
1. **Findings:** R03 reports only the known token formats. The name checks no longer produce findings, in any file.
2. **"Ask Claude" unchanged:** `hasAnySecret` (`lib/llm/secret-scan.ts`) keeps today's name checks as well as the token formats, so nothing more reaches Claude. Split the detectors so the name checks serve only that scan; keep them out of `detectSecrets` and the R03 path.
3. **New token formats (user's list):** distinctive prefix and fixed or minimum length only, each with an RX comment and examples:
   - OpenAI: `sk-proj-…` and legacy `sk-…`. **A minimum length is required** (OpenAI's real key length, e.g. `sk-` plus 40 or more characters), so `sk-button` or a short `sk-…` string never matches.
   - Anthropic: `sk-ant-…` (check the real length; it must not also count as an OpenAI match).
   - Google API key: `AIza` + 35 characters.
   - GitLab personal token: `glpat-` + its length.
   - npm token: `npm_` + 36 characters.
   - SendGrid: `SG.` + 22 + `.` + 43 characters.
   - Twilio: `SK…` / `AC…` + 32 hex, **held**: mochi is confirming with the user whether to include them (both are IDs, not secrets).
   Check each length against the vendor's documented format and say in the PR where it came from (no links to other public repos' PRs or issues).
- **Rule-eval (boba):** expected effect: R03 loses its name-based catches (`db-password-literal`, `jwt-secret-literal`, `session-with-secret`) and its name-based false alarms. Add one flagged case per new format and one clean look-alike each (`sk-button`, a short `AIza` string, …). Save before/after results.
- **Docs (mochi, on merge):** RULES.md R03, KNOWN-LIMITATIONS (the name misses; the list of formats), DESIGN-DECISIONS' test-files line (now the same everywhere). TESTING.md's `rules.ts` builder list: `secretFindings` → `getSecretFindings` (R03 findings, token formats only), plus `getSecretsOutsideComments` (was `anySecretFindings`, then briefly `getTokenOrNameSecrets`: every secret check, names included, comment lines skipped; user, 2026-12-30); "FAKE tokens" becomes `MOCK_SECRETS` when S8-C13 renames the export.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit` and the tests pass; rule-eval R03 shows no name-based false alarm; the "Ask Claude" secret-scan tests pass unchanged.
- **Tests (kimchi):** each new format and its look-alike, no finding from a name check, `hasAnySecret` still true for a name-based secret.
- Branch `release-0.8.0-s8-c12` from `origin/release-0.8.0`; PR into `release-0.8.0`. Touches `lib/diff/secret.ts` and `lib/diff/constants/secret/`; #291 touches `lib/llm/`, so whichever merges later rebases.

## S8-C13. Renames: `firstUse` → `firstNonImportMatch`, `withLine` → `addLineNumber`, `withOldLine` → `addOldLineNumber` (boba, kimchi for tests; XS); asked by the user, 2026-12-29 — **merged (#293, 2026-12-30)**
**Why:** the name doesn't say what it does: it returns the first added line a rule matches that isn't an import or `require` line (type-only imports skipped), falling back to the first import.
- Rename the function and its file (`lib/diff/util/first-use.ts` → `first-non-import-match.ts`); update the callers (`lib/diff/code.ts`, `util/regex-finding.ts`, `weak-random.ts`, `navigation.ts` from #289, which already imports it as `{ firstUse as firstNonImportMatch }` (725f454; user, 2026-12-29), so there it only drops the alias) and any comment naming it (e.g. `lib/diff/regex/import.ts`). No behaviour change.
- **Tests (kimchi):** the files that import it or name it (`first-use.test.ts`, `rules.first-use.test.ts`, `rules.type-imports.test.ts`, `type-only-import.test.ts`, `import-line.test.ts`), renamed to match where they're named after it.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit` and the tests pass; `git grep -i 'firstUse\|first-use'` outside `planning/` finds nothing.
- Branch `release-0.8.0-s8-c13` from `origin/release-0.8.0` once #289 is merged; PR into `release-0.8.0`. #292 (S8-C12) may touch the same callers: whichever merges later rebases.
- **Also `withLine` → `addLineNumber` (user, 2026-12-29; folded in here, same callers):** in `lib/diff/util/finding-id.ts`, it adds the new-file line number to a finding, or returns it unchanged when there's none. #289 already imports it as `{ withLine as addLineNumber }` in `util/regex-finding.ts` (9262383); drop the alias. Callers: `auth-checks.ts`, `code.ts`, `cors.ts`, `fail-open.ts`, `secret.ts`, `weak-random.ts`, `util/regex-finding.ts`. Tests (kimchi): `finding-id.test.ts`. Its sibling `withOldLine` becomes `addOldLineNumber` (user, 2026-12-29). Acceptance grep also covers `withLine\b` and `withOldLine`.
- **Test helper too (kimchi; user, 2026-12-29):** in `lib/__tests__/fixtures/rules.ts`, `code(patch, filename)` becomes `getCodeReportForPatch(hunkLines, filename = 'src/a.ts')` (`hunkLines`: the hunk's lines without its `@@` header; not `patchLines`, which is a fixture helper; user, 2026-12-29), its body as named steps (`const patch = …`, `const hunks = parsePatch(patch)`, `return getCodeReport({ hunks, filename })`). Not plain `getCodeReport`: five test files import the real one too. Update its callers (about 15 test files, plus `authChecks` and `codeRuleIds` in the fixture). Test files only; on the same S8-C13 branch.
- **`FAKE` → `MOCK_SECRETS` (kimchi; user, 2026-12-29, name changed 2026-12-30):** in `lib/__tests__/fixtures/rules.ts`, the token-shaped fake secrets for the R03 and Ask Claude tests; about 20 test files import it. #292 already imports it as `FAKE as MOCK_SECRETS` in its 13 files (69786cf), including boba's `scripts/ai-eval/r007/__tests__/scan.test.ts`; rename the export and drop those aliases. #292's files also destructure it after the imports (`const { ghp, jwt } = MOCK_SECRETS`; user, 2026-12-30), so there only the import changes; the other importers get the same destructuring only where a file uses `MOCK_SECRETS` more than once (user, 2026-12-30: "if necessary"); a single use keeps `MOCK_SECRETS.x`. Test files only, on the same S8-C13 branch; **waits for #291 and #292 to merge**.
- **Blank lines after early returns (CODER.md; user, 2026-12-29):** add the 4 missing ones in `first-use.ts` (lines 13, 16, 49 on `release-0.8.0`) and `code.ts` (line 32), found by banh-mi after #289 had merged.
- **Name for `firstUse`:** `firstNonImportMatch` (user, 2026-12-29; its comment covers the import fallback). #289 already renamed its internals (`matchOf` → `ruleMatchFn`, `closingIndex` → `getMultiLineImportEnd`, 63e272f and 56fed0c).

## S8-C14. Frontend code names: "llm" instead of "Claude" (takoyaki, kimchi for tests; S–M); asked by the user, 2026-12-29 — **merged (#295, 2026-12-30)**
**Why:** code names should say what the code does (prompt an LLM), not name one product. The user's choices (2026-12-29): **frontend only**, a follow-up after #291 (#291 stays as it is), and the word **"llm"**. No behaviour or copy change.
- **Renames:**
  - `app/components/ask-claude/` → `app/components/llm/`
  - `AskClaudeSection` (+ `Props`) → `LlmSection` (+ `Props`)
  - `app/components/_lib/ask-claude.ts` → `_lib/llm.ts`
  - Then "chat" → "prompt" (the user, 2026-12-30: "there are no chat features"): `_lib/chat-link.ts` → `prompt-link.ts`, `buildPromptUrl`, `promptUrl`, `OpenPromptLink`, `OPEN_PROMPT_PENDING`; `CLAUDE_NEW_CHAT_URL` stays (claude.ai's real page). The names below are as first briefed.
  - `_lib/use-ask-claude.ts` → `_lib/use-llm-prompt.ts`, `useAskClaude` → `useLlmPrompt`
  - `types/ui/ask-claude.ts` → `types/ui/llm.ts`
  - `buildClaudeUrl` → `buildChatUrl`, `claudeUrl` → `chatUrl`, `OpenClaude` → `OpenChatLink`, `OPEN_CLAUDE_PENDING` → `OPEN_CHAT_PENDING`, `copyForClaude` → `copyPrompt`
  - `lib/shared/ask-claude-questions.ts` → `lib/shared/llm-questions.ts`, `ASK_CLAUDE_QUESTIONS` → `LLM_QUESTIONS` (only the frontend imports it)
- **Unchanged:** names without "Claude" (`AskPanel`, `AskDialog`, `AskFindingList`, `AskCallout`, `AskRow`); visible copy ("Ask Claude", "Open Claude", …); `CLAUDE_NEW_CHAT_URL` (it really is claude.ai); everything outside the frontend, imported under its current name: the route `/api/pr/ask-claude`, the `askClaude` response field, `fetchAskClaudePrompt`, the `AskClaude*` types, `lib/shared/ask-claude-limits.ts`.
- **Split two files too (user, 2026-12-29; same branch, since both are renamed here):** no behaviour change.
  - `_lib/llm.ts` (was `ask-claude.ts`, 8.4 KB, near Biome's 10 KB limit) becomes four files: `_lib/llm-rows.ts` (groups, labels, location, the question as reason, `buildAskRows`, `rowsIn`), `_lib/llm-view.ts` (`chooseView`, `isLongPrompt`, `formatKb`), `_lib/chat-link.ts` (`CLAUDE_NEW_CHAT_URL`, `buildChatUrl`), `_lib/llm-download.ts` (`downloadFileName`, `buildDownloadJson`).
  - `AskPanel.tsx` keeps the button, the dialog and the layout; `AskHint.tsx` (the short and long hint), `AskStatus.tsx` (the opened line, the copy-blocked and fetch-error callouts) and `ShareButtons.tsx` (Copy for Claude and Download JSON, with the "Copied" line) move out.
  - kimchi's imports in `ask-claude.test.ts` and `ask-claude.link.test.ts` move to the new files.
- **Tests (kimchi):** update and rename to match: `AskClaudeSection.test.tsx`, `ask-claude.test.ts`, `ask-claude.link.test.ts`, `AskPanel.*.test.tsx`, `ask-panel-setup.ts`, `ask-claude-fixtures.ts`, `lib/__tests__/ask-claude-questions.test.ts`, `src/__tests__/ask-claude.prerender.test.tsx`. Same branch, after takoyaki's hand-off.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit`, the tests and `pnpm run build` pass; `git grep -i claude -- app types/ui lib/shared/llm-questions.ts` finds only visible copy, `CLAUDE_NEW_CHAT_URL` and imports of the unchanged backend names.
- Branch `release-0.8.0-s8-c14` from `origin/release-0.8.0` once #291 is merged; PR into `release-0.8.0`. `app/components/llm/` sits beside the backend's `lib/llm/`; import paths keep them apart (`@/app/components/…` vs `@/lib/llm/…`).

## S8-C15. Drop R03's always-empty `apiKey`, `password` and `ssh` slots (boba, kimchi for tests; XS–S); asked by the user, 2026-12-30 — **merged (#294, 2026-12-30)**; the scan's per-type helpers stay, since `findFirstTokenOrNameSecret` uses them
**Why:** since S8-C12, only `secret` can hold an R03 finding; `getSecretsReport` always sets `apiKey`, `password` and `ssh` to `null`. No behaviour change.
- Remove the three from `SecretAnalysis` (`lib/types/pr/metadata.ts`) and from what fills or reads them: `lib/diff/secret.ts` (the empty report, `SECRET_SCAN_ORDER` and the per-type lookup), `lib/diff/aggregator.ts`'s `[r.secret, r.apiKey, r.password, r.ssh]`, and any helper only they used (e.g. the matching `get…FoundData` in `util/format-data.ts`). Check `lib/diff/core.ts` too.
- **Keep** the name rule sets in `lib/diff/constants/secret/rules.ts` (`apiKey`, `password`, `ssh`): `findFirstTokenOrNameSecret` (was `detectAnySecret`, renamed on #292) and Ask Claude's `hasAnySecret` still use them.
- **API response unchanged:** `lib/schemas/` doesn't expose those keys (checked on #292's branch, 2026-12-30). If one turns out to reach the response, stop and tell mochi.
- **Tests (kimchi):** fixtures and assertions that build or read the three slots.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit` and the tests pass; `analyzeDiff` output for the rule-eval cases is unchanged before and after.
- Branch `release-0.8.0-s8-c15` from `origin/release-0.8.0` once #292 is merged; PR into `release-0.8.0`. Touches `lib/types/pr/metadata.ts` (conflict-prone); S8-C13 touches `secret.ts` too, so whichever merges later rebases.

## S8-C16. Server-only lint: relative `./llm` only for the lib/ files (takoyaki, XS); found by banh-mi in #295's review, 2026-12-30 — after #295 (S8-C14) merges
**Why:** `biome.jsonc`'s S8-C6 group blocks `./llm` and `../llm` everywhere it applies, on the grounds that "app/ and src/ have no folder by those names". S8-C14 added `app/components/llm/`, so a relative import of it from `app/components/` is wrongly blocked; #295's `PRResults` imports it by full path to get around that.
- Move the relative `./…` and `../…` patterns into an override for the lib/ files in that group only (`lib/shared/**`, `lib/schemas/**`, `lib/url.ts`, `lib/api.ts`, `lib/api-constants.ts`), where they really mean `lib/llm`. app/ and src/ stay covered by `@/lib/llm` and `**/lib/llm`. Correct the comment.
- `PRResults` may go back to a relative import, with the workaround comment removed.
- **Acceptance:** `pnpm run check` passes; a temporary `import … from '../lib/llm/…'` in an app/ file and a `./llm/…` import in `lib/api.ts` still fail; `./llm/LlmSection` from `app/components/` passes (checked once, then removed; say so to mochi, not in the PR). No test files change.
- Branch `release-0.8.0-s8-c16` from `origin/release-0.8.0` once #295 is merged; PR into `release-0.8.0`.

## S8-C17. "Download prompt": the file holds the prompt as sent (takoyaki, kimchi for tests, galbi syncs `design/`; XS); asked by the user, 2026-12-30 — after #295 (S8-C14) merges
**Why:** "Copy for Claude" and "Open Claude" already give the exact prompt text, but "Download JSON" wraps it in `{ promptVersion, pr: { url }, prompt }`, so the file isn't what Claude gets (line breaks show as `\n`). The user wants both to be the text actually sent.
- **Download:** the button becomes **"Download prompt"** and saves the prompt text exactly as copied, as `prrev-<owner>-<repo>-<number>.md` (the user, 2026-12-30), type `text/markdown`. `buildDownloadJson` goes; `downloadFileName` gives `.md`; `downloadJson` in `use-llm-prompt.ts` becomes `downloadPrompt`. The file's bytes equal the copied text.
- **Copy:** unchanged; it already copies the prompt text. Check it and the download read the same string.
- Copy that names the JSON file goes too (button label, comments naming "Download JSON", D25 references in code). Layout unchanged.
- The prompt version and PR URL that only the JSON wrapper held are dropped; prompt v8 (on hold) would put the URL in the prompt itself.
- **Design (galbi, after takoyaki's PR merges):** "Download JSON" → "Download prompt" in `design/ai-assessment.html` and `design/ai-states.html`; no other change (the user: takoyaki builds directly, galbi syncs after).
- **Docs (mochi, on merge):** DESIGN-DECISIONS' D25 line, FEATURES if it names the JSON download.
- **Tests (kimchi):** the file name ends `.md`; the downloaded text equals the copied text and the prompt from the route; no JSON wrapper; the button's label.
- **Manual check (user):** "Download prompt" saves `prrev-<owner>-<repo>-<number>.md`, and its contents match what "Copy for Claude" pastes.
- **Acceptance:** `pnpm run check`, `pnpm exec tsc --noEmit`, the tests and `pnpm run build` pass; `git grep -i "download json\|buildDownloadJson"` outside `planning/` and `design/` finds nothing.
- Branch `release-0.8.0-s8-c17` from `origin/release-0.8.0` once #295 is merged; PR into `release-0.8.0`. S8-C16 touches `biome.jsonc` and `PRResults`, so the two can run in parallel.
