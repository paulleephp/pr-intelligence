Sprint 7 — AI assessment of flagged findings (optional, with the user's own Anthropic key)

Renumbered from Sprint 6 on 2026-12-04, when the design work became Sprint 6; task IDs are now S7-T0 to S7-T5 (older PRs, `design/` may still say S6 or Sprint 6).

**Moved to Sprint 8 (user, 2026-12-18):** the AI work below now belongs to Sprint 8 (`SPRINT8.md`); Sprint 7 ships without it. Task IDs stay S7-T*.

**Go (user, 2026-12-22): AI assessment gives meaningful insight.** The user decided from their own check; the planned `scripts/ai-eval/` study was not run. The AI work below resumes. (Was ON HOLD from 2026-12-06 for S7-T16, a due-diligence study of whether AI assessment gives meaningful insight (accuracy on a labelled set of real findings, usefulness rated by the user, how often findings are even eligible). Go, reshape or drop was the user's decision.)

Status: scoped and briefed 2026-11-24 (moved here from Sprint 4). Renumbered from Sprint 5 on 2026-11-27, when the polish work became Sprint 5. Prerequisite from Sprint 4: line numbers and stable IDs on findings. Replaces the original Sprint 4 "Core analysis" plan (security invariant analysis and change-impact analysis), which is in git history at commit `44160c8`.

## Reshaped: open Claude with the prompt filled in (user, 2026-12-22)
**The PR's title and description are sent too (user, 2026-12-23):** they're often where the "why" lives (e.g. sigi_agrisas#129's description says the bcrypt cost was lowered to 8, which the finding's snippet can't show). Proposed by mochi, not yet confirmed: the description is cut to about 1,000 characters and goes through the same secret scan as the snippets; a match drops the description, not the findings. Empty descriptions are left out (no `"description": null`).

**Decision (user, 2026-12-22):** "open claude with prompt filled in" ... "api key is gone". "Verdict stays in Claude. The evaluation is up to the user. We're not interested in the result." This replaces sending to Anthropic's API with the visitor's key (B, 2026-12-06) and everything that came with it: the key field, the browser call and SDK, verdicts and token counts in our page, and the 10 KB send cap. Copy and download (A) stay. Claude stays the only AI platform. Sections below that describe the key, the browser call, budget or results are superseded where they disagree with this one.

1. The visitor clicks "Ask Claude" next to the findings.
2. Our server builds the prompt: our fixed instructions plus the eligible findings (flagged JS/TS lines with ±5 lines of context, every exclusion and the secret check as before, no test or fixture files).
3. The page copies the prompt to the clipboard and opens Claude with it filled in: Claude Desktop through `claude://claude.ai/new?q=<prompt>` (documented by Anthropic: fills the message box, never sends by itself, cuts `q` at about 14,000 characters), or Claude on the web through `https://claude.ai/new?q=<prompt>` (not documented; the user checks it works, otherwise the visitor pastes).
4. The visitor reviews and sends it in Claude, on their own Claude plan, and reads the answer there.

**Limits:** a prompt over about 14,000 characters opens Claude without `q` and the visitor pastes from the clipboard; over 30 KB, nothing is offered (as before). There's no other cap.
**What stays:** which findings are sent and why (below), the security exclusions, the secret check, public repositories only, the not-sent lists, and the rule's severity never changing. **What's gone:** API keys, `@anthropic-ai/sdk`, `api.anthropic.com` in the CSP, verdicts, token counts and the Assess loading and error states.

## First: CI workflow (carried over from Sprint 4, decided 2026-11-25)

Before the AI work, add a GitHub Actions workflow that runs `npm run check`, the type check and the tests on every PR, so every Sprint 7 PR is checked by CI. Brief: `SPRINT7-TASKS.md` S7-T0. **Moved into Sprint 5 as P17** (user, 2026-12-02), with the deploy to our own server (P18).

## Prerequisite: HTTPS on the server (2026-12-02)

**Met:** `https://prrev.you` has been live since 2026-12-03. **Sprint 7 can't ship without HTTPS:** the page that takes the user's API key must not be served over HTTP, or a network attacker could change it to steal the key. The domain is `prrev.you` (user, 2026-12-02), with HTTPS from P18's first deploy.

## The user's own Anthropic key (decided 2026-11-24) — superseded 2026-12-22: no API key (see "Reshaped" above)

**Wording (user, 2026-12-06):** the UI never says "bring your own key"; that framing is dropped. The key line starts "It goes from your browser straight to Anthropic…".

- AI assessment runs **only with the user's own Anthropic API key**. The app has no AI key of its own and never pays for or proxies AI usage on its own account.
- **Claude is the only AI platform** (decided 2026-11-24): "stick to one idea and do it well". No provider choice, no provider abstraction, and no plans for other platforms.
- **The key never reaches our server (user, 2026-12-06: "I like A, B, no key on server. everyone happy").** Two ways to use AI:
  - **B. Send to Claude from the browser:** our server builds the filtered payload (all exclusions and the secret check below) and returns it to the browser; the browser sends it straight to Anthropic's API with the user's key, using the SDK's browser opt-in. The key is held in the page's memory for that one call, then cleared. Never stored (server, database, browser storage, URL) and never logged (`docs/DESIGN-DECISIONS.md`).
  - **A. Copy or download, no key:** the same payload with our instructions, to paste into the user's own Claude. No verdicts in the app.
- **Why (2026-12-06):** with the key relayed through our server, users would have to trust that we never log or keep it, and a compromised server or dependency could collect every key sent. Sending from the browser leaves only the user's browser and Anthropic holding the key. The remaining risk, script on our page reading the key as it's typed, is limited by a strict Content-Security-Policy (S7-T14) and no third-party scripts.
- **Spend limit:** the key form suggests using a key from a separate Anthropic Console workspace with a low monthly spend limit, since Anthropic keys aren't scoped (D18 wording).

## Narrative (what the user should understand)

> The rules have already run, and their results stand on their own. **AI assessment is optional, but it helps** for some findings: a rule can find *where* something risky changed, but not judge *what* the change does. For findings the rules answer completely, we deliberately send nothing to the AI.

Every screen in this feature tells that story: why AI is offered, which findings it helps with and why, and which findings are not sent and why.

## Which findings are sent, and why

Single source of truth: one constant mapping each rule to `eligible: boolean` and a short user-facing reason. The backend uses it to decide what to send; the frontend shows the same reasons. Proposed location `lib/llm/eligibility.ts` (exact path decided in the brief).

**Only JS/TS source code is ever sent to AI** (decided 2026-11-24). That's where the analysis should focus, and it's the simplest promise to keep. All remaining eligible rules are JS/TS code rules.

**Sent to AI (rule finds the spot in JS/TS code; AI judges the change):**

| Rule | User-facing reason |
|------|--------------------|
| R002 auth check removed | Was the check removed, or moved somewhere else (e.g. middleware)? |
| R012 crypto algorithm changed | Is the new algorithm weaker or stronger? |
| R013 password hashing changed | Did hashing get weaker (lower cost factor, faster algorithm)? |
| R015 unsafe navigation | Is the value validated or constant before it reaches `window.location`? |
| R016 code execution / DOM sink | Is the input sanitized or constant? |

**Not sent, for security reasons (decided 2026-11-24):** secrets, database schema, production configuration, CI workflows and infrastructure files are never processed by the LLM. Redaction depends on our detectors recognising every secret format; a one-off format they miss would be sent unredacted. For these files the risk of a leak outweighs the benefit, so they are excluded outright rather than redacted.

| Rule | User-facing reason |
|------|--------------------|
| R007 secrets | For security reasons, secrets are never sent to AI. |
| R003 migration added/modified | For security reasons, database schema is never sent to AI. |
| R004 migration deleted | For security reasons, database schema is never sent to AI. |
| R009 production config | For security reasons, production configuration is never sent to AI. |

CI workflows and infrastructure files had their own rules, R006 and R011, until P19 removed them (2026-12-03). They're still never sent: they aren't JS/TS, and only JS/TS hunks are sent. The UI keeps naming them in the security line.

**Not sent, on purpose (deterministic: the rule's answer is complete):**

| Rule | User-facing reason |
|------|--------------------|
| R005 dependencies | AI knowledge of vulnerable versions is outdated and can be wrong. (A vulnerability database would be the right tool; not in scope.) |
| R001 auth files modified, R014 security-sensitive path | The finding is the location itself. |
| R010 test files removed | The finding is the fact itself. |
| R008 | Not implemented. |
| R018 script permission change | The finding is the fact itself. |

## What is sent

- For each eligible finding: rule ID and condition, file path, and the flagged lines with 5 lines of context either side from the patch.
- **Send cap: 10 KB of JSON** for the findings data (our fixed instructions don't count). **Copy and download cap: 30 KB** (30,000 bytes); over that, nothing is offered and the UI says the PR is too large. 10 KB means 10,000 bytes, measured as UTF-8 (changed from 10,000 characters by the user, 2026-12-02, so the "10 KB" shown in the UI is literally true; for ASCII code the two are the same). Over the cap, the request isn't sent and the UI says "Too large for AI assessment (over 10 KB)"; copy and download are still offered up to 30 KB. At about 650 bytes per finding, roughly 15 findings fit. Decided 2026-11-24. Never whole files, never anything outside the PR's diff.
- **JS/TS files only:** a hunk is sent only from a file matching `JS_TS_FILE_PATTERN`.
- **Files excluded outright:** even a JS/TS file is never sent if it has an R003, R004, R007 or R009 finding, or matches migration, schema, `.env*` or production-config paths.
- **No test or fixture code** (user, 2026-12-22, after S7-T16 Part 1: 22 of 23 eligible findings were in test files): a finding in a test or fixture file is never sent. Test files are the app's existing definition (`isTestPath` or `isTestFile` in `lib/diff/util/test-path.ts`): a `__tests__`, `test`, `tests`, `e2e`, `fixture` or `fixtures` folder, or a `.test.`/`.spec.` file name. The finding still shows as usual, listed as not sent.
- **Secret check as a second line of defence:** every remaining hunk is run through the secret detectors before sending. If anything matches, the hunk is dropped (not redacted) and the finding is listed as "not sent: possible secret".
- **Public repositories only** (decided 2026-11-24). AI assessment isn't offered for private repos (`base.repo.private` from `pulls.get`, no extra request); the section says "AI assessment isn't available for private repositories". Deterministic analysis is unaffected.
- No repository source, no code from outside the PR (`docs/DESIGN-DECISIONS.md`). The AI is told it only sees the diff.

## What comes back

Per finding, validated with Zod:
- `verdict`: `"confirmed"` (the risk is real) · `"likely-harmless"` · `"worse-than-rule"` (more serious than the rule's severity suggests) · `"unclear"` (diff doesn't show enough)
- `explanation`: short (about 80 words max), plain language, referencing line numbers
- **The rule's severity never changes.** The verdict is shown next to it (Deterministic First). This replaces the original item "AI returns severity levels".
- A "likely harmless" verdict is a natural input to the backlog's "mark as safe" idea later; not in this sprint.
- Findings need a stable ID (e.g. rule + file + line) so verdicts can be matched back. The coder adds this if it doesn't exist.

## Backend deliverables (carried from the original plan, adjusted) — 1 to 4 superseded 2026-12-22 (no Claude call, key, budget or verdicts); 0 stays, returning the prompt

0. **Payload route:** `GET /api/pr/assessment-payload?url=` builds the filtered payload on our server and returns it (S7-T3). No key, no Claude call on our server.
1. **Claude call (runs in the browser since 2026-12-06):** via the official `@anthropic-ai/sdk` with its browser opt-in, loaded only when the user clicks "Assess", in one module (`assess(payload, key) → verdicts + token usage`). No provider interface: there is only one platform.
   - Default model: Claude Opus 5.5 (`claude-opus-5-5`). Set `output_config.effort` explicitly (this model defaults to `medium`; thinking can't be turned off).
   - Use structured outputs (`output_config.format` with the verdict schema) so the response is valid JSON, then still validate with Zod.
   - Security-related code can trigger the model's safety refusals (`stop_reason: "refusal"`). Check `stop_reason` before reading the result, enable the server-side refusal fallback (`fallbacks: "default"`), and show "Claude declined to assess this" rather than a generic error.
   - Coder: confirm SDK calls against the SDK docs; don't write them from memory.
2. **Key handling:** the user's own key, from the browser straight to Anthropic, never sent to our server, never stored or logged (`docs/DESIGN-DECISIONS.md`). A strict Content-Security-Policy (S7-T14) allows the page to connect only to our own API and `api.anthropic.com`.
3. **Budget:** before sending, show the number of findings, the request size against the 10 KB cap (e.g. "6.2 KB of 10 KB"), and an estimated token count; after, show tokens actually used. Over the cap, don't send.
4. **Validation and retry:** responses validated with Zod; an invalid response is retried once with the validation error, then reported as failed.
5. **No cache or database this sprint** (decided 2026-11-24). Each assessment calls Claude again; on the user's own key that costs them cents. See "Future deliverables".

## Frontend — 2 to 4 superseded 2026-12-22 (no key field, no sending, no results); 1 and 5 stay, plus "Ask Claude"

Built on the Vite frontend (S7-T15, `VITE-FRONTEND.md`), not Next.js: the AI section (S7-T4) and the CSP (S7-T14) start after S7-T15 merges. The payload builder, the Claude client and the payload route (S7-T1 to S7-T3) don't depend on how the pages are built.

1. **"AI assessment" section**, below the deterministic results, always visible:
   - **Why it's offered:** "Optional. The rules above already ran. For N findings in this PR, a rule can tell where something changed but not whether the change is harmful. AI assessment helps judge those."
   - **Will be sent:** the eligible findings in this PR, each with its reason from the table above.
   - **Not sent, for security reasons:** R007, R003, R004 and R009 findings in this PR, stated explicitly: "For security reasons, we only send JavaScript/TypeScript code to AI. Secrets, database schema, production configuration, CI workflows and infrastructure files are never sent."
   - **Not sent, on purpose:** the deterministic findings in this PR, each with its reason.
   - **No eligible findings:** say so plainly and don't offer the button. Which message (user, 2026-12-02):
     - every finding is deterministic: "AI wouldn't add anything for this PR: all findings are deterministic"
     - nothing can be sent and at least one finding is held back for security (`excluded-security`, `excluded-file` or `possible-secret`): **"Nothing in this PR can be sent to AI"**, with "Its findings are either never sent for security reasons or already fully answered by the rules. The lists below show why for each one."
2. **Before sending:**
   - **Anthropic API key field**, with new wording from D18 saying the key goes from the browser straight to Anthropic, never reaches our server and is never stored, plus the spend-limit suggestion (draft: "It goes from your browser straight to Anthropic, never to our server, and is never stored. Tip: use a key from a workspace with a low spend limit." No "Bring your own key", user 2026-12-06). A password-type input; not saved in the browser.
   - The number of findings, the request size against the 10 KB cap (e.g. "6.2 KB of 10 KB"), and estimated tokens.
3. **During / after:** loading state (AI is slower than the rest of the page); errors explained (invalid key, rate limit, token limit, declined, invalid output, provider error, network; mapped from what Anthropic returns, D18); tokens used. **Token limit** means Anthropic capped or restricted the request for the user's account, for whatever reason (usage or spend limit, credit, access); it's unrelated to our 10 KB cap (clarified by the user, 2026-12-02; error kind `usage-limit` in S7-T2).
4. **Results:** each verdict shown next to its finding, with the rule's severity unchanged. Verdicts use text and icons; colors from STYLEGUIDE.md, never color alone.
5. **Copy and download (A, in this sprint since 2026-12-06):** "Copy for Claude" and "Download JSON", whenever there's something eligible and the payload is at most 30 KB, with or without a key. One JSON document: our instructions (the same prompt the app sends), the prompt version, the PR URL and the findings with their snippets. It contains exactly what would be sent: the same JS/TS-only selection, the same security exclusions and the same secret check.

## Future deliverables (not this sprint)

- *(Download of the assessment data moved into this sprint on 2026-12-06 as copy and download, Frontend 5.)*
- **Verdict cache (Supabase)** (deferred 2026-11-24; reconsider only once everything else is done): store verdicts so the same PR isn't sent twice. Public repos only. Key: owner, repo, PR number, head SHA, model and prompt version. Store verdicts, explanations and token usage only: never the API key, never the code sent. The UI would then show "Assessed on <date> · <model>" instead of the form. Needs a decision on the database client (recommended: Supabase JS client with plain SQL migrations).

## Dropped from the original plan

- **Change-impact analysis** ("called by", "consumed by", "breaks downstream consumers"): needs code outside the PR, which is the same source-access problem as `docs/DESIGN-DECISIONS.md`, plus token cost on the user's key.
- **Security invariant inventory** across the repo: same reason. Within the diff, it's covered by the R012/R013/R002 assessments above.

## Open questions

- None blocking.

Task briefs: `SPRINT7-TASKS.md`.
