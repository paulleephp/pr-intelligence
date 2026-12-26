# Sprint 7: Task Briefs (AI assessment with the user's own Anthropic key)

Spec: `SPRINT7.md`. Read the whole spec before starting any of these tasks, especially "Which findings are sent" and "What is sent". **The security exclusions are the most important part of this feature; when in doubt, don't send.**

**Prerequisite from Sprint 4:** S4-T4 (line numbers and stable IDs on findings) merged.

No database this sprint: the verdict cache is deferred (SPRINT7.md "Future deliverables").

**Order**
- **JS/TS-only findings (user, 2026-12-11):** D19 (galbi, the "look at these files" note) can start now; S7-T22 (boba) after #144 merges, then S7-T23 (boba, R007 name rules as data); S7-T24 (takoyaki) after D19 and S7-T22. S7-T22 and S7-T24 reach `main` in the same release. Details in the section before S7-T22.
- **boba's queue (2026-12-12):** S7-T19 → S7-T20 → S7-T21 (security and hosting, briefs in `private/HOSTING-AND-SECURITY.md`; user, 2026-12-09) → S7-T23 → S7-T17 (user: go, 2026-12-12) → M1 → the P15 comment cleanup (later, user 2026-12-12).
- **After S7-T21: usage metrics M1 (boba, SQLite) with M2 (galbi) and M3 (takoyaki)** from `METRICS-AND-PRIVACY.md` (user, 2026-12-09). The privacy page ships in the same release as the recording, or before it. Open for the user before M3: how long records are kept (proposed 12 months) and the wording.
- **Before everything else: D13, then S7-T6** (after submit: scroll to the results, hide the input, analyze another PR; user, 2026-12-05, "higher priority than the rest"). Independent of the AI work.
- **Next: the results page in reading order (user, 2026-12-05, "second prioritized task"):** D16 (galbi, layout, includes the D15 tooltip) and S7-T8 (boba, repository info) in parallel, then S7-T9 (takoyaki, the new layout), then S7-T7 (the Blast radius tooltip, on the heading where S7-T9 puts it).
- **Follow-ups from the user's #178 checks (2026-12-18):** S7-T37 (takoyaki) before S7-T7 and S7-T15, since they change the same components. Then the gap-free grid: D22 (galbi, now), then S7-T38 (takoyaki) after S7-T37 merges (user, 2026-12-18: back in Sprint 7; Sprint 7.1 dropped).
- **boba (user, 2026-12-18): S7-T39**, the R001 and R002 gaps found by the rule benchmark.
- **Then: S7-T15, the frontend without Next.js (Vite)** (user, 2026-12-06: "they need to be placed after high-priority tasks, so that the later tasks no longer rely on next.js"). Plan: `VITE-FRONTEND.md`.
- All of these come before the AI work. **S7-T14 (CSP; no longer on the AI hold, user 2026-12-09) and S7-T4 (AI section) start only after S7-T15 merges**, so they're written for the Vite build. S7-T1, S7-T2 and S7-T3 don't touch Next.js (server code, `lib/`) and may run alongside S7-T15 if someone is free.
- **Any time, alongside (boba, XS): S7-T10**, no CI run for a PR that only changes docs (user, 2026-12-06).
- **Paused for S7.1-T1 (user, 2026-12-19; `SPRINT7.1.md`): S7-T11**, check a release before visitors get it, and keep old page chunks (user, 2026-12-06). The chunk carry-over must work for both `_next/static/` and Vite's `assets/`, or wait for S7-T15.
- **takoyaki, XS, as soon as #129 (D17) merges: S7-T13**, one font weight each for Condensed and Mono (user, 2026-12-06). Fits before S7-T6, which waits for D13.
- **Any time, alongside (boba, XS–S): S7-T12**, `zod/mini` instead of `zod` to cut about 35 KB from the page (user, 2026-12-06).
- **boba, S, after #139 merges: S7-T18**, R016's HTML-injection check on `.vue` and `.svelte` files (user, 2026-12-08).
- S7-T0 (CI) is done: it shipped in Sprint 5 as P17.

**Moved to Sprint 8 (user, 2026-12-18):** S7-T16, S7-T1 to S7-T5, S7-T27, D21 and building D18, so Sprint 7 can finish and ship without them. They keep their S7 IDs, and their briefs stay below. S7-T14 (CSP) stays in Sprint 7.

**On hold (user, 2026-12-22): the Sprint 8 AI work (S7-T1, S7-T3, D25, S7-T4, S7-T5) and its branch (e.g. `release-0.8.0`) wait until the user decides what to do with the rest of the AI eval (S7-T16 Parts 2 and 3).** Nothing AI goes into `release-0.7.2` meanwhile, except the ai-eval scripts (#203). **D25 lifted (user, 2026-12-23): galbi starts the "Ask Claude" design now, on `release-0.8.0` (made from `release-0.7.2` on 2026-12-23).** **Hold lifted (user, 2026-12-26): Part 2 is enough. Everything ships with Ask Claude in v0.8, with no Part 3 first.** **Dropped (user, 2026-12-26): "Get an AI review" (S7-T27, D21) and Part 3**: Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste. Ask Claude is the only AI feature in v0.8. **Prompt 6 ships (user, 2026-12-26):** more prompt tweaking isn't expected to change much; no prompt 7. Then S7-T1, S7-T3, S7-T4 (from D25), S7-T5.

**Reshaped (user, 2026-12-22): "open Claude with the prompt filled in", no API key** (`SPRINT7.md`, "Reshaped"). S7-T2 is dropped (#205 closed). S7-T3 returns the prompt; S7-T4 becomes the "Ask Claude" section, designed first as D25. S7-T14 no longer gates S7-T4. Order: S7-T1 → S7-T3 → D25 → S7-T4 (after S7-T15).

**Go (user, 2026-12-22): AI assessment gives meaningful insight.** The user decided from their own check; the planned `scripts/ai-eval/` study was not run. S7-T1 to S7-T5 and building D18 go ahead in the order below. S7-T27 and D21 stay on hold (they waited on S7-T16 Part 3). (Was: **ON HOLD (user, 2026-12-06).** First S7-T16, a due-diligence study of whether AI assessment gives meaningful insight. Every AI task below (S7-T1 to S7-T5, D18; S7-T14 no longer, user 2026-12-09) waits for its result and for the user's go. If the answer is no, the AI tasks are dropped or reshaped; if yes, they resume in the order below, adjusted by what S7-T16 found.)
| Step | Task | Who | Size | Starts when |
|---|---|---|---|---|
| 0 | **S7-T16 due diligence: does AI add meaningful insight?** | boba (harness, data), the user (runs it, rates, decides) | M | after boba's prioritized tasks (S7-T8, T10, T11, T12); alongside S7-T15 |

**AI work, in order, once S7-T16 says go** (the key never reaches our server, user 2026-12-06: "I like A, B, no key on server". The browser calls Anthropic directly with the user's key (B); our server only builds the filtered payload. Copy and download of the same payload, no key needed, ship in this sprint (A). See SPRINT7.md "The user's own Anthropic key".)
| Wave | Task | Who | Size | Starts when | Touches |
|---|---|---|---|---|---|
| A | S7-T1 eligibility and payload builder | boba | M | after boba's prioritized tasks; may run alongside S7-T15 | `lib/llm/`, analysis route, `lib/schemas/pr-analysis.ts` |
| A | S7-T2 Claude client (runs in the browser) | boba | M | alongside S7-T1 | `lib/llm/`, new `@anthropic-ai/sdk` |
| A | D18 AI section design update | galbi | S | now (PR #132, in review) | `design/ai-*.html` |
| B | S7-T3 payload route | boba | S | S7-T1 merged | `server/routes/`, `lib/api.ts` |
| C | S7-T14 (private brief) | boba | S | S7-T15 merged | see private brief |
| C | S7-T4 AI section ("Ask Claude", reshaped 2026-12-22) | takoyaki | M | S7-T15, S7-T1, S7-T3, D25 merged | AI components on the Vite frontend |
| — | S7-T5 tests | kimchi | — | after each merge above | test files |
Reviewer after each PR. S7-T1, S7-T2 and S7-T3 are server code and `lib/` only: nothing in them may import from `next` or depend on how the pages are built.

## S7-T0. CI workflow (backend, S; first, carried over from Sprint 4)
**Done: shipped in Sprint 5 as P17 (user, 2026-12-02),** together with the deploy to our own server (P18). Kept for the record; S7-T15 V2 removes the `next typegen` step.
**Role:** Coder (backend)
**Files:** new `.github/workflows/ci.yml`; README (Tech Stack, Contributing) and AGENTS.md Tech Stack via mochi.

**Scope**
- A GitHub Actions workflow on pull requests into `sprint-*`, `staging` and `main`, running in order:
  1. `npm ci`
  2. `npx next typegen` (without it, `tsc` fails on `LayoutProps` in a fresh checkout)
  3. `npm run check` (Biome lint, formatting, import order)
  4. `npx tsc --noEmit`
  5. `npx vitest run`
- Pin the Node version to the one the project uses. No secrets are needed: tests don't call GitHub or Claude.
- (R006 was removed in P19, so this PR gets no CI finding.)

**Acceptance:** the workflow runs on its own PR and passes. `npm run check` starts green (Sprint 4 PRs #26 and #27). Biome's remaining infos (`noUselessStringRaw`) and the `docs/style-guide.html` size warning don't fail it, which the user accepted.

## S7-T1. Eligibility and payload builder (backend, M) — **go (user, 2026-12-22)**; was on hold for S7-T16
**The PR's title and description are sent too (user, 2026-12-23):** they're often where the "why" lives (e.g. sigi_agrisas#129's description says the bcrypt cost was lowered to 8, which the finding's snippet can't show). Confirmed (user, 2026-12-23): the description is cut to 1,000 characters and goes through the same secret scan as the snippets; a match drops the description, not the findings. Empty descriptions are left out (no `"description": null`).
**Role:** Coder (backend)
**Depends on:** S4-T4 (Sprint 4)
**First step:** make `id` required on findings in `aggregate.findings`, in both the type (e.g. `Finding = Pattern & { id: string }`) and the Zod schema, and update the tests that build findings without ids. Verdicts are matched back by id, so it must always be present (deferred from S4-T4).
**Files:** new `lib/llm/eligibility.ts`, `lib/llm/payload.ts`, `lib/llm/constants.ts`; types in `lib/types/llm/`; `lib/types/pr/metadata.ts`; `lib/schemas/`; the analysis route

**Scope**
- **Eligibility constant** (single source for backend and UI): every rule in `RISK_RULES` → `{ status: "sent" | "excluded-security" | "deterministic", reason: string }`, using the exact user-facing reasons in SPRINT7.md. Sent: R002, R012, R013, R015, R016. Excluded for security: R003, R004, R007, R009. Everything else deterministic.
- **`buildAssessmentPayload(files, findings, repoIsPrivate)`**, a pure function, applying SPRINT7.md "What is sent" in this order:
  1. Private repo → nothing is sent; status `private-repo`.
  2. Keep findings whose rule is `sent`.
  3. Drop any finding whose file isn't JS/TS (`JS_TS_FILE_PATTERN`), with outcome `excluded-file`. A defensive guard only: the five sent rules already run on JS/TS files only, so this shouldn't happen.
  4. Drop any finding whose file has an R003, R004, R007 or R009 finding, or whose path matches migration, schema, `.env*` or production-config patterns (reuse the existing path constants). CI and infrastructure files never reach this step: they aren't JS/TS (step 3).
  4a. Drop any finding in a test or fixture file (`isTestPath(filename) || isTestFile(filename)`, reuse them; don't add a pattern), with outcome `excluded-test` (user, 2026-12-22, after S7-T16 Part 1: 22 of 23 eligible findings were in test files).
  5. Cut the flagged line with 5 lines of context either side from its patch hunk. Keep the patch's `+`/`-`/space markers and include removed lines inside the window (R002 is about removals). Never reach outside the hunk.
     - Fill `line` on each `AssessmentFinding` (`lib/types/llm/payload.ts`, from S7-T2) so the prompt can cite line numbers.
     - **R002 from a removed line has no `line`** (Sprint 4 decision: no position in the new file). The payload builder must still locate it, e.g. by recording the removed line's position in the old file or in the hunk (an `oldLine` field set by `parsePatch`). Add that here as part of S7-T1; don't send R002 without context.
  6. Run the secret detectors over each snippet. **Any match → drop the finding** with status `possible-secret`. Never redact-and-send. **Comments included (user, 2026-12-22):** scan the snippet as it will be sent, comment lines kept. The detectors strip comments today, so a key in a commented-out line inside the window would otherwise go to Claude (S7-T16 Part 1).
  7. **Changed 2026-12-22 (user):** no 10 KB send cap and no `too-large` status (nothing is sent from the app). Keep the 30 KB copy cap (`too-large-to-copy`). In the preview, replace `available` with `askAvailable` (public repo and something eligible) and keep `copyAvailable`; drop `limitBytes`. Was: Serialize to JSON and measure it in UTF-8 bytes (e.g. `Buffer.byteLength(json, "utf8")`). Over **10 KB** (10,000 bytes): status `too-large`, it can't be sent to Claude from the app, but copy and download still work. Over **30 KB** (30,000 bytes): status `too-large-to-copy`, nothing is offered.
- **Per-finding outcome** for the UI: `sent`, `excluded-security`, `deterministic`, `excluded-file`, `excluded-test`, `possible-secret`. The `excluded-test` reason text for the UI: mochi gets it from the user with D18's other reasons. (`not-js-ts` was dropped by the user on 2026-12-02: it can't occur, see step 3.)
- **Preview in the analysis response:** add `aiAssessment: { available, copyAvailable, reason?, findings: [{ id, outcome, reason }], payloadBytes, limitBytes: 10000, copyLimitBytes: 30000 }`. It must not contain the snippets themselves. `available` (send to Claude) is false for private repos, no eligible findings, or over 10 KB. `copyAvailable` is false for private repos, no eligible findings, or over 30 KB. The limits go in `lib/llm/constants.ts`.
- **Private flag:** read `base.repo.private` from the `pulls.get` response the analysis route already makes. No extra request.

**Out of scope:** calling Claude; serving the payload (S7-T3).

**Acceptance (fixtures)**
- An R015 finding in `src/nav.ts` → sent, snippet is lines n−5 to n+5.
- An R016 finding in a file that also has an R007 finding → `excluded-file`, nothing from that file in the payload.
- An R002 finding whose snippet contains an `AKIA…` key → `possible-secret`, not in the payload.
- An R016 finding in `test/e2e/app.test.ts`, in `src/__tests__/a.ts` and in `src/fixtures/b.ts` → `excluded-test` each, nothing from those files in the payload; an R015 finding in `src/contest/entry.ts` is still sent.
- A hand-built R016 finding on a non-JS/TS file (the rules never produce one) → `excluded-file`, nothing from that file in the payload.
- Eligible findings whose JSON is over 10,000 bytes → `too-large`, `available: false`, `copyAvailable: true`; over 30,000 bytes → `too-large-to-copy`, both false.
- Private repo → `available: false`, reason `private-repo`, payload empty.
- The preview never includes snippet text.

## S7-T2. Claude client, in the browser (backend, M) — **dropped (user, 2026-12-22: open Claude with the prompt filled in; no API key)**; built in #205, closed without merging. Its prompt rules (`lib/llm/prompt.ts` in #205) move to S7-T3
**Changed 2026-12-06 (user): the call goes from the visitor's browser straight to Anthropic. The key never reaches our server.**
**Role:** Coder (backend)
**Files:** new `lib/llm/claude.ts`, `lib/llm/prompt.ts`, `lib/schemas/ai-assessment.ts`; add `@anthropic-ai/sdk`

**Scope**
- One function, no provider interface (Claude is the only platform): `assess({ payload, apiKey }): Promise<AssessResult>`. `AssessResult` is either `{ ok: true, verdicts, usage: { inputTokens, outputTokens }, model }` or `{ ok: false, error: "invalid-key" | "rate-limited" | "usage-limit" | "refused" | "invalid-output" | "provider-error" | "network" }`.
- **Runs in the browser.** The module must work in the Vite frontend (S7-T15): no Node APIs (`Buffer`, `fs`, `process.env`) and nothing from `next`; use `TextEncoder` for byte counts. The SDK is loaded with a dynamic `import()` when the visitor clicks "Assess", so Vite puts it in its own hashed chunk under `/assets/`, outside the first page load. Report the size of that chunk in the PR. It must also be safe to import in the prerender build (`entry-server.tsx`, `VITE-FRONTEND.md`): no browser globals read at module level, and the SDK is only imported inside the function.
- **Implementation** (SPRINT7.md "Claude call"):
  - Official SDK, client created per call with the user's key and the SDK's browser opt-in (`dangerouslyAllowBrowser`, which sends Anthropic's direct-browser-access header). Never read a key from the environment or anywhere but the argument.
  - Model `claude-opus-5-5`; set `output_config.effort` explicitly (`"high"`); don't send `thinking: { type: "disabled" }` or `budget_tokens` (both rejected by this model).
  - Structured output with the verdict schema (`output_config.format`), then validate with Zod anyway.
  - Check `stop_reason` before reading the result. Enable the server-side refusal fallback (`fallbacks: "default"` with its beta flag). A final `refusal` → `error: "refused"`.
  - Invalid output → retry once with the validation error in the prompt, then `invalid-output`.
  - Map SDK errors with the SDK's typed error classes (authentication → `invalid-key`, rate limit → `rate-limited`, connection errors → `network`), not by matching message text.
  - **`usage-limit`** (user, 2026-12-02; SPRINT7.md's "token limit"): Anthropic capped or restricted the request for the key's account, for whatever reason: spend or usage limit reached, credit balance too low, or the key not permitted to use the model. It has nothing to do with our own 10 KB cap. Map it from the SDK's typed errors for permission and billing; check the SDK and API error documentation for which types and codes these are. If a case can only be told apart by message text, map it to `provider-error` instead and list it in the PR.
  - **Confirm every SDK call against the SDK's documentation:** browser use, and structured outputs and fallbacks together on the beta messages endpoint from a browser in particular. If a feature we rely on isn't available to browser calls, stop and tell mochi before working around it. Don't write SDK calls from memory.
- **Prompt** (`lib/llm/prompt.ts`), versioned with a `PROMPT_VERSION` constant (returned with results; would be part of a future cache key). Also used as the instructions in the copy and download (S7-T4), so it must read well on its own:
  - The AI sees only diff snippets from one PR, never the whole repository, and must answer "unclear" when the snippet doesn't show enough.
  - Per finding: verdict (`confirmed` / `likely-harmless` / `worse-than-rule` / `unclear`) and an explanation of about 80 words max that references line numbers.
  - It must not assign or change severity.
- **Never log** the API key or the payload, not even to the browser console. Errors record only the error kind and status code.

**Acceptance:** with the SDK mocked, each error kind maps correctly, the retry happens exactly once, the key never appears in any log call, a valid response yields typed verdicts with token usage, and the module imports nothing Node-only.

**Decisions (boba, #205, 2026-12-22):**
- `usage-limit` covers 402 (billing or credit), 403 (permission), the 429 spend-limit codes (`enforced_spend_limit_reached`, `contract_spend_limit_reached`, checked before `rate-limited`) and 404 (a model the organization can't use). 529 and other 5xx → `provider-error`. Connection errors, timeouts and a failed SDK chunk load → `network`. An empty key → `invalid-key` without a request.
- An organization with legacy zero data retention or HIPAA readiness gets a 401 for any browser request, even with a valid key; it shows as `invalid-key`. S7-T4's invalid-key message should mention it ("…or your organization doesn't allow requests from a browser").
- With structured output, the default refusal fallback skips models later than 5.5, so some refusals stand; they end as `refused`.
- The verdict is lowercased before validation. The answer must name every finding ID exactly once, or it counts as invalid output (one retry).
- Token usage sums `usage.iterations` when present (a declined attempt before a fallback counts), plus the retry. `model` is the model that answered; `promptVersion` is returned.
- Logging is `{ kind, status }` only, per the brief (stricter than CODER.md's "log every caught error"); the SDK's own logger is off.
- The payload type `AssessmentFinding` (`lib/types/llm/payload.ts`) has an optional `line` so the prompt can cite line numbers; S7-T1 fills it.
- The SDK chunk is about 460 KB raw, 97 KB gzipped, loaded only when the visitor clicks "Assess".
- Anthropic's docs advise against calling the API from a browser because a developer's key would be exposed in page code. Here it's the visitor's own key, but any script that runs on our page could read it, so the CSP (S7-T14) must merge before S7-T4 ships.

## S7-T3. Payload route (backend, S) — **go (user, 2026-12-22)**; was on hold for S7-T16
- **Group repeated findings (user, 2026-12-24, from S7.2-T15):** R002 now reports every removed check, so a refactor can give dozens of near-identical findings. The prompt builder groups findings with the same file and the same trimmed evidence into one entry listing all their lines (as D27 does on the page), so the prompt doesn't repeat snippets or pass the 30 KB limit for nothing.
**Changed 2026-12-22 (user): the route returns the prompt.** Besides the payload, it returns `prompt`: the full text to paste into Claude (our fixed instructions, `PROMPT_VERSION`, the PR URL, then each finding's rule, condition, file, lines and snippet), plus `promptChars`. Reuse the prompt rules from #205's `lib/llm/prompt.ts` (diff only; answer "unclear" when the snippet doesn't show enough; never change severity; about 80 words per finding with line numbers), asking for a plain-text answer a person reads, not JSON. No 10 KB cap: over 30 KB → 400 as before; `promptChars` lets the page decide whether the prompt fits in the link (about 14,000 characters).
**Changed 2026-12-06 (user):** no key and no Claude call on our server. The route only hands out the filtered payload; the browser sends it to Claude (S7-T2) or offers it to copy or download (S7-T4).
**Role:** Coder (backend)
**Depends on:** S7-T1
**Files:** new `server/routes/assessment-payload.ts`, mapped in `server/app.ts`; `lib/schemas/`; `lib/api.ts` and `lib/api-constants.ts` (allowlist); `docs/DESIGN-DECISIONS.md`via mochi

**Scope**
- `GET /api/pr/assessment-payload?url=<PR URL>`, the `url` validated with the existing Zod schema:
  1. Re-fetch the PR and build the payload **on the server** with S7-T1. The security exclusions and the secret check always run on our server, before any code reaches the browser for sending.
  2. Private repo, nothing eligible, or over 30 KB → 400 with the reason.
  3. Otherwise `{ payload, payloadBytes, limitBytes: 10000, copyLimitBytes: 30000, promptVersion }`. Over 10 KB is not an error here: the browser only offers copy and download then.
- Same per-visitor limit as the other routes (it counts as one request), same 300-file limit. `Cache-Control: no-store`.
- `lib/api.ts`: add the endpoint to the allowlist, with Zod validation of the response. The default 20s timeout is fine: no AI call happens here.
- Nothing about a key: the route takes no key, and no request to our server ever carries one.

**Acceptance:** private repo → 400 before the payload is built; over 30 KB → 400; 10–30 KB → 200 with the payload; the response never contains anything S7-T1 dropped.

## S7-T4. AI assessment section (frontend, M) — **go (user, 2026-12-22)**; was on hold for S7-T16
**Reshaped 2026-12-22 (user): "Ask Claude", no API key.** Build from D25 (not D18's key and results screens). The section keeps "why it's offered", the sent and not-sent lists and the states for private repos, no eligible findings and over 30 KB. On "Ask Claude": fetch the prompt from S7-T3, copy it to the clipboard, and open Claude with it filled in (`claude://claude.ai/new?q=` for Desktop, `https://claude.ai/new?q=` for the web, as D25 lays out); over about 14,000 characters, open Claude without `q` and say "Paste it into the new chat". Copy and download stay. **Out:** the key field, `assess()`, loading and error states for the API, tokens, verdicts and results. **Depends on:** S7-T15, S7-T1, S7-T3, D25; not S7-T2 or S7-T14. Where the scope below disagrees, this note wins. Manual checks for the user: the Desktop link opens Claude with the prompt filled in and not sent; the web link fills the prompt (if it doesn't, the paste fallback is the default).
**Also:** the landing page's "How it works" step 2 says "No AI involved" (S6-T10). Propose new wording to the user and change it with this task.

**Role:** Coder (frontend)
**Depends on:** S7-T15 (Vite; build the section on the new frontend), S7-T1 (preview data), S7-T2 (Claude client), S7-T3 (payload), D18 (design update), S7-T14 (CSP; must be merged before this ships, since it lets the page reach `api.anthropic.com`)
**Design:** build from the merged prototype `design/ai-assessment.html`, `design/ai-states.html` and `design/ai-results.html` (D2, #48) as updated by D18 (new key wording, copy and download), including the approved copy (verdict labels, not-sent lines, form, errors, results footer). Use the ready page's key form (with the lock icon) in both places, with D18's key line. **No "Bring your own key" anywhere in the UI** (user, 2026-12-06).
**Files:** a new `ai-assessment/` folder next to the other components, wherever S7-T15 leaves them (today `app/components/`): section, key form, copy and download, finding lists, verdict badge. Place the section below the deterministic results; verdict display next to findings in the existing finding views. Class lists with `cn()`.
**Built for the Vite frontend (S7-T15):** no `next/*` imports. The page is prerendered (`VITE-FRONTEND.md`), so the section must render the same on the server and in the browser: the preview comes with the analysis, which only exists after a submit, so nothing AI-related is in the prerendered HTML. Clipboard, download (`Blob` + object URL) and the SDK are used only in event handlers. Everything the section loads comes from our own origin, except the call to `api.anthropic.com`, so it works under S7-T14's CSP; no inline `style` attributes in new components (Tailwind classes only).

**Scope** (SPRINT7.md "Frontend" 1–5, using its exact wording)
- **Always visible.** Shows why AI is offered and which findings in this PR will be sent, each with its reason.
- **Two not-sent lists:** "For security reasons…" (with the JS/TS-only statement) and "Not sent, on purpose". Also show `possible-secret` and `excluded-file` outcomes with plain explanations.
- **States:**
  - private repo: "AI assessment isn't available for private repositories"
  - no eligible findings, no button: "AI wouldn't add anything for this PR: all findings are deterministic" when every finding is deterministic; "Nothing in this PR can be sent to AI" (with its body text, SPRINT7.md Frontend 1) when at least one is held back for security. Decide from the per-finding outcomes.
  - over 10 KB: "Too large for AI assessment (over 10 KB)", with copy and download still offered
  - over 30 KB: too large for copy and download too (D18 wording)
- **Send to Claude (B):**
  - password-type key input with D18's key line ("It goes from your browser straight to Anthropic…"); `autocomplete="off"`; the key is held only in component state and is never written to `localStorage`, cookies or the URL; clear it after the call
  - on "Assess": fetch the payload from S7-T3, then call `assess()` from S7-T2 in the browser. **The key goes only to `api.anthropic.com`; no request to our own server ever contains it.**
  - the size against the cap
- **Copy and download, no key (A):** "Copy for Claude" (to the clipboard; the button shows "✓ Copied" for about 3 s and a `role="status"` line says "Copied. Paste it into a new chat with Claude.", D18) and "Download JSON", both from the S7-T3 payload: one JSON document `{ instructions, promptVersion, pr: { url }, findings: [...] }`, where `instructions` is the S7-T2 prompt, so pasting it into Claude works as it is. File name `prrev-<owner>-<repo>-<number>.json`. Offered up to 30 KB, and alongside the key form when sending is possible.
- **During:** loading state; the call can take tens of seconds. **After:** tokens used, the model, and errors explained per kind, mapped from Anthropic's documented errors (banh-mi, #132 review): 401 → invalid key · 429 with `error.details.error_code: "enforced_spend_limit_reached"`, 402 (billing, low credit), 403 (permission) and 404 for the model (no access) → Anthropic account limit · any other 429 → rate limited · 500, 529 and other 5xx → provider error · 400, 413 and anything else unmapped → provider error · refusal → declined · unreadable answer after one retry → invalid output · no response → network ("Couldn't reach Anthropic"). S7-T2's `usage-limit` and `rate-limited` follow the same split.
- **Copied announcement:** keep the `role="status"` element in the page but empty, fill it on copy and clear it after about 3 s (a live region only reliably announces text added after it's in the page). The "✓" is `aria-hidden`, so the button reads "Copied".
- **The browser call is deliberate:** it needs Anthropic's CORS opt-in, the SDK's `dangerouslyAllowBrowser` (sends `anthropic-dangerous-direct-browser-access: true`). That's intended here, with the visitor's own key and no key of ours (SPRINT7.md); don't "fix" it later.
- **Results:** each verdict next to its finding; the rule's severity unchanged. Text and icons, STYLEGUIDE.md colors, never color alone.
- Results live in component state only; reloading the page clears them (no cache this sprint).

**Acceptance:** renders every state above against fixture data; the key isn't present in storage, the URL or the DOM after submit; no request to our origin carries the key; copy and download contain exactly the S7-T3 payload plus the instructions; works at mobile width. "Manual checks" note for the user: a real assessment with their own key on a public PR, and copy and download pasted into Claude.

## S7-T5. Tests (AI tasks) — **go (user, 2026-12-22)**; was on hold for S7-T16
**Role:** Tester
**Scope**
- S7-T1: one test per filtering step and per outcome; the 10 KB and 30 KB boundaries (exactly at each limit and one over; include a multi-byte case, e.g. accented characters, where the character count is under the limit but the byte count is over); the preview never contains snippet text. **Security tests are the priority:** for each excluded rule (R003, R004, R007, R009), prove nothing from that file reaches the payload, even when an eligible rule fires on the same file.
- S7-T2: error mapping (including `usage-limit` and `network`), the single retry, no key in logs (spy on `console`), refusal handling, no Node-only imports.
- S7-T3: private repo rejected; the 30 KB limit; nothing dropped by S7-T1 in the response; per-visitor limit applies.
- S7-T4: every UI state; the key isn't in storage, the URL or the DOM after submit; **no `fetch` to our own origin contains the key** (spy on `fetch`); copy and download content; the AI components render with `renderToString` without touching browser globals (the prerender rule).

## S7-T6. After submit: scroll to the results, hide the input, analyze another PR (takoyaki, S) — merged (#159); added by the user, 2026-12-05
**Why (user, 2026-12-05):** "Also, on mobile, after clicking analyzing PR, the page should scroll to below; it currently looks like nothing happened. We can also Hide the input after entering the PR URL and give user option to analyze another PR after the analysis is complete. This can be put on next sprint, but with higher priority than the rest"
**Depends on:** D13, merged (#130): `design/after-submit.html` and `design/css/after-submit.css`. Built from that prototype.

**Behavior** (the look is D13's):
1. **Scroll on submit:** when an analysis starts, the page scrolls so the compact line that names the PR (D13, `id="analysis"`) sits just below the sticky header (`scroll-margin-top: 80px`), with the loading skeleton under it, if it isn't already in view. On a phone that is always the case today; on wide screens it usually isn't needed. Smooth scrolling, but instant with `prefers-reduced-motion`. Don't move focus; the existing status line already announces "Analyzing…". **"In view" (takoyaki, #159):** the scroll is skipped only when the line's top sits between the header (80 px) and 40% of the viewport height; a strict in-view test would never scroll on a phone, where the line shows but the skeleton is off screen.
2. **Input hidden after submit:** once a valid URL is submitted, the form is replaced by a compact line that names the PR being analyzed (D13 decides what it shows). It stays hidden while loading and after the results arrive.
3. **"Analyze another PR":** shown when the analysis is complete (results or the no-findings result). It brings the input back, empty and focused. The current results stay until the next analysis starts, then the steps above repeat.
4. **Errors keep the input:** if the request fails (400, 404, 429, the 300-file limit, timeout, network), the input comes back with the URL still in it and the error under it, as today, so it can be corrected. The 3-second wait after an analysis (S6-T8) still applies.
5. The landing sections (machines, How it works) still hide while there is a result, as today.

**Out of scope:** the URL in the page address and the browser's back button (not asked for).
**Acceptance:** matches D13; all five points; no browser checks by agents; manual checks for the user go to banh-mi by message, with a copy in the PR under `Manual checks` (375 and 1280 px; submit, loading, result, Analyze another PR, an error case; reduced motion on and off).
**Tests (kimchi, after merge):** input hidden after submit and while loading; "Analyze another PR" shown only when complete, brings back an empty, focused input; results kept until the next submit; input and URL kept on each error; scroll called on submit (mocked `scrollIntoView`) with `behavior` depending on reduced motion.

## S7-T7. "What is blast radius?" tooltip (takoyaki, S) — prioritized, after S7-T6; added by the user, 2026-12-05
**Merged (#209, 2026-12-23); decisions (takoyaki):** the pointer can move from the button onto the popup without it closing (150 ms grace), so its text can be read and selected; a click pins it open (with a mouse, a click while hovering keeps it open, a second click closes it); the button has `aria-expanded`, `aria-controls` and `aria-describedby` pointing at the popup; the section skeleton has no placeholder next to its heading bar (as in D15), the summary tile does.
**Why (user, 2026-12-05):** "Another prioritized task for next sprint. Add tooltip with question mark icon next to Blast radius header. It should explain what blast radius is when clicked or hovered over it"
**Depends on:** D15 merged (galbi designs it first).
- A question-mark icon button right after the "Blast radius" heading, **outside the `<h2>`** in the same flex row, so the heading's accessible name stays "Blast radius" (banh-mi, #131 review). After S7-T9 that heading is in the Blast radius section (blast radius details and Affected areas); if the summary keeps a "Blast radius" label next to the level, it gets the same button (and a placeholder of the same size in the skeleton, so nothing moves). Icon in its own SVG file, like the other icons.
- **Opens on hover, on keyboard focus and on click or tap.** Click or tap toggles it, which is what makes it work on phones. It closes on Escape, on a click or tap outside, and when the pointer or focus leaves (unless it was opened by a click).
- **Accessible:** a real `<button>` with an accessible name ("What is blast radius?"), `aria-expanded`, and the text tied to it with `aria-describedby` or as a disclosure. At least 24 × 24 px touch target. Doesn't cover the heading, stays on screen at 375 px.
- **Text** (draft by mochi from `docs/DESIGN-DECISIONS.md`; the user may edit it in review): "How far this PR's changes reach. It counts the changed files (lockfiles, snapshots, images and files with no real change are left out) and the top-level modules they touch. The level is the higher of the two: Contained is up to 10 files in 1 module, Moderate 11–30 files or 2–3 modules, Wide 31 or more files or 4 or more modules. It's worked out from the list of changed files only, so it doesn't follow imports into code the PR didn't change. The test line is shown separately and doesn't change the level." Level names are the ones the badges use (`_lib/blast-radius.ts`: Contained, Moderate, Wide; corrected from Low/Medium/High by galbi in #131). Keep the level names and numbers in one place: build them from the same constants the blast-radius levels use, so the text can't go out of date.
- No new dependency for the popup.
- **Use D20's help text (2026-12-16):** after S7-T26 the popup also explains the largest file, lists what isn't counted and says "The level is the highest of the three." The text in `design/analysis-files.html` (D20, #162) replaces the draft above.
- **Shorter text (user, 2026-12-22, D23 #200):** two sentences, replacing D20's: "How far this PR's changes reach, based on the changed files, the top-level modules they touch and the largest JS/TS file; the level is the highest of the three. It reads only the list of changed files, so it doesn't follow imports, and the test line doesn't change the level." No bands or exclusion list, so the "level numbers match the constants" test below no longer applies.
**Acceptance:** matches D15; works with mouse, keyboard and touch; "Manual checks" note (375 and 1280 px; hover, Tab + Escape, tap and tap outside).
**Tests (kimchi, after merge):** the button's name and `aria-expanded`; opens on click, focus and hover, closes on Escape and outside click; the text's level numbers match the blast-radius constants.

## S7-T8. Repository info for the PR (boba, S) — merged (#174, 2026-12-17); added by the user, 2026-12-05
**Decisions in #174 (boba, accepted by mochi 2026-12-17):** `stars` and `forks` are `number | null` (null when `repos.get` fails, so a failure doesn't read as 0; then `description` and `website` are null and `topics` is []). `latestRelease.name` falls back to the tag, and `publishedAt` is nullable. `fullName` and `url` fall back to the PR's `base.repo`. `/api/pr` makes 3 GitHub requests; the per-visitor limit and the 500-request reserve are unchanged.
**Why (user, 2026-12-05):** the results need to say which project the PR belongs to: "project name, url, stars, forks, description, website and list of tags with latest release link".
- `GET /api/pr` adds a `repository` object: `fullName` (`owner/repo`), `url`, `stars`, `forks`, `description` (nullable), `website` (GitHub's `homepage`, nullable), `topics` (array), and `latestRelease` (`{ name, tag, url, publishedAt }` or null).
- **Two more GitHub requests** per PR: `repos.get` and `repos.getLatestRelease`. No release (404) gives `latestRelease: null` and isn't an error. If either request fails for another reason, the PR still loads and `repository` has what's known (at least `fullName` and `url`, which come from the PR itself). Requests run in parallel with `pulls.get`. Our per-visitor limit is unchanged.
- **"Tags" are the repository's topics** (mochi's reading: the labels under the description on GitHub; they come with `repos.get`, so no extra request). If the user meant version tags, that's one more request, decided in review.
- **Website** is shown as a link only if it is an `http:` or `https:` URL; otherwise null (it's free text set by the repo owner). Zod schema in `lib/schemas/`, type under `lib/types/`, both updated.
- Not a conflict-prone file this time, but `lib/schemas/pr-metadata.ts` and the metadata type change: S7-T9 starts after this is merged.
**Tests (kimchi, after merge):** all fields mapped; no release gives null; a failed `repos.get` still returns the PR; a website that isn't http(s) gives null; the schema rejects a malformed `repository`.

## S7-T9. Results page in reading order (takoyaki, M) — merged (#178, 2026-12-18); added by the user, 2026-12-05
**Decisions in #178 (takoyaki, accepted by mochi 2026-12-17):**
- Links: the project link opens the meta line, and the PR link covers only the title, since links can't nest.
- Dates are shown in UTC ("Dec 3, 2026", with the full time in the tooltip). An unparseable `createdAt` drops "· opened".
- Project tiles: a null stars or forks tile is left out, but 0 still shows. The release date shows only when `publishedAt` is set. The website is shown without its scheme or a trailing slash.
- Skeleton: it has a Largest file row (D20), and 3 Changed files rows at every width.
- The help button is left to S7-T7.
- `PRDashboard` is split into FilesBySeverity and LineChangesCard, and `BlastRadiusCard` becomes BlastRadiusSection.
- Files to look at stays full width (D19).
**Fixes after the user's manual check 1 (fixtures#14, 2026-12-18; takoyaki, e615b94):**
- From 1024 to 1279 px, Blast radius "Largest file" puts its path and line text on a full-width line under the label and badge, through a new `wide` option on `MetricRow`. It applies only when the row has a level badge; without one (no JS/TS lines), the row keeps its two-column layout, since the text otherwise drew over the label (d04f5f4, after banh-mi's re-review).
- At 640 px and below, Affected areas shows full paths with `BreakablePath`, like Changed files' phone list.
**Why (user, 2026-12-05):** "I think we need to organize the way the information is presented on the analysis result page. Currently the result page looks visually appealing because there is right mix of text and visual elements however, when you actually use the anlaysis results, I find that I have to jump between each sections a lot of times to really comprehend the results."
**Depends on:** D16 (layout) and S7-T8 (repository info) merged. Built from the merged prototype.
**Order, top to bottom, left to right (user):**
1. **Summary** stays at the top, as the aggregate of all findings, with three additions:
   - The project, for example `nodejs/node`, linked to the repository.
   - When the PR was created (`createdAt`, already in the response), as a date with the full timestamp on hover and in a `<time>` element.
   - Blast radius shows only its level (for example "Wide"); the details move to section 5.
2. **Project info**, about the size of Risk indicators: project name and link, stars, forks, description, website, topics and a link to the latest release. Fields that are empty are left out.
3. **Risk indicators.**
4. **Line changes** (user: "it will go after Risk indicators"; it appears once).
5. **Files by severity**, then **Files by type**.
6. **Blast radius**: the blast radius details (files, modules, tests) and **Affected areas** together, as one section (user: "the blast radius from summary and the affected areas are actually one related topic").
7. **Changed files**, as now.
- With no findings, sections that have nothing to show follow D3 and D16 (for example, no Risk indicators list); the order stays the same.
- **No Affected areas is not the same as no findings** (banh-mi, #131 review): areas come only from path-rule findings (`docs/DESIGN-DECISIONS.md`), so a PR whose findings are all, say, R002, R005, R015 or R016 has findings but no areas. Show D16's empty-areas text whenever there are no areas, with or without findings. Today `AffectedAreas.tsx` returns `null` with no areas, and `PRResults.tsx` hides `PRDashboard` and puts line changes in `PRSummary` with no findings (D3); both change with D16.
- The skeleton follows the new order, so nothing jumps when the results arrive.
**Acceptance:** matches D16; the order above at every width; "Manual checks" note (375, 768, 1024, 1280 px; a PR with findings, one without, a repository with no release, no website and no topics).
**Tests (kimchi, after merge):** section order; project and created date in the summary; empty project fields left out; blast radius level only in the summary and details in the Blast radius section; no-findings layout; skeleton order.

## S7-T10. Skip CI for doc-only PRs (boba, XS) — any time in Sprint 7; added by the user, 2026-12-06
**Why (user, 2026-12-06):** "dont run ci if the PR is just doc changes".
- In `.github/workflows/ci.yml`, add `paths-ignore` to the `pull_request` trigger: `**/*.md` and `docs/**` (all of `docs/` is text and images the build doesn't use). `design/` stays checked (Biome lints its HTML, CSS and JS), and so does every other path.
- A PR that changes docs **and** anything else still runs CI, because `paths-ignore` only skips when every changed file matches.
- The `workflow_call` trigger is unchanged, so a deploy still runs the full checks before it builds.
- **Safe today:** no branch has protection rules or required checks (checked 2026-12-06). If required checks are added later, a skipped run would leave the PR waiting forever; then switch to a small job that always reports success for doc-only PRs.
- Not in scope: skipping the deploy when a merge into `main` only changes docs (the deploy is then a no-op rebuild). Ask the user if wanted.
**Acceptance:** a PR that touches only `.md` files or `docs/` shows no CI run; one that also touches code runs CI. The user can see this on the next doc-only and code PRs; no test files needed.


## S7-T11. Check a release before it goes live (boba, M) — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S7-T12. Lighter Zod: `zod/mini` (boba, XS–S) — any time in Sprint 7; added by the user, 2026-12-06
**Why:** Zod is a 45 KB (gzip) chunk of the page's ~180 KB of JavaScript (build of 2026-12-04), because its method-chaining API keeps every method in the bundle. `zod/mini` is the same package and version with a function-style API that the bundler can trim. The user chose it over Valibot and hand-written guards (user, 2026-12-06: "zod/mini it is"): most of the saving, same validation and the same error shape.
**Files:** `lib/schemas/*.ts` (6 files, about 75 schema calls), `types/ui/api.ts`; AGENTS.md Tech Stack "Validation" row via mochi.
**Scope**
- Import from `"zod/mini"` everywhere, server included, so there is one style. No file imports `"zod"` after this.
- Mechanical rewrite: chained checks move into `.check()` (`z.int().check(z.positive())`, `z.string().check(z.minLength(1))`), modifiers become wrappers (`z.optional(…)`, `z.nullable(…)`), `satisfies z.ZodType<T>` becomes `z.ZodMiniType<T>`. `z.object`, `z.string`, `z.enum`, `z.array` and `z.int` stay.
- `safeParse` and `error.issues` in `lib/api.ts` and `server/lib/request.ts` stay as they are. Same accepted and rejected inputs as before; error messages may differ in wording, and nothing in the UI shows them.
- No schema changes beyond the syntax.
**Acceptance:** `npx tsc --noEmit`, `npm run check` and the whole test suite pass with no test changes; the build's Zod chunk, measured once (`gzip -9c <chunk> | wc -c`), reported in the PR before and after. Expected: under 10 KB.
**Tests (kimchi, after merge):** none expected beyond the existing suite; kimchi checks no test imports `"zod"` directly.

## S7-T13. One font weight each for Condensed and Mono (takoyaki, XS) — after D17 (#129) merges; added by the user, 2026-12-06
**Why:** fonts are 89 KB per visit; dropping Plex Sans Condensed 700 and Plex Mono 500 saves about 24 KB (89 → 65 KB). The user picked galbi's option in D17 (user, 2026-12-06: "galbi's pick looks good").
**Depends on:** #129 merged (the prototype with the new weights).
**Files:** `app/layout.tsx`, `app/page.tsx`, `app/components/Header.tsx`, `app/components/landing/HowItWorks.tsx`, any other file that uses those weights (galbi's usage list in #129).
**Scope**
- `app/layout.tsx`: `IBM_Plex_Sans_Condensed` weight `["600"]`, `IBM_Plex_Mono` weight `["400"]`. Plex Sans unchanged.
- `font-bold` → `font-semibold` on the hero h1 (`page.tsx`) and the Header wordmark, so the class says what's drawn. In `HowItWorks.tsx`, change the step titles' `font-medium` to **`font-normal`, don't just remove it**: Tailwind's preflight sets `b, strong { font-weight: bolder }`, which would ask for Mono 700 and get a fake bold (banh-mi, after #129 merged). Nothing else may ask for Condensed 700 or Mono 500 afterwards (grep the display and mono classes).
- Use `cn()` in each component whose classes change (CODER.md §14).
**Acceptance:** the build's `_next/static/media` has no Condensed 700 or Mono 500 files and preloads 3 font files instead of 5; matches the merged D17 prototype; "Manual checks" note for the user (375 and 1280 px: hero, wordmark, "How it works", a card title, mono file paths; no fake-bold look).
**Built in #140 (takoyaki, 2026-12-09):** also the "How it works" `<h2>` (`font-medium` in mono → `font-normal`, matching `design/css/how.css`, `.how h2` 400); 3 fonts preloaded (was 5). Folded in: `RX-066:` dropped from the `ChangedFilesTable.tsx` comment.
**Tests (kimchi, after merge):** update any test that checks those classes; a test that `layout.tsx` asks for only Condensed 600 and Mono 400, if that can be checked without a build.

## S7-T14. Content-Security-Policy (boba, S) — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S7-T15. Frontend without Next.js: Vite (boba, takoyaki, kimchi, mochi; M–L, 3–4 agent days) — after the prioritized tasks, before S7-T14 and S7-T4; added by the user, 2026-12-06
**Why (user, 2026-12-06):** "they need to be placed after high-priority tasks, so that the later tasks no longer rely on next.js". About 49 KB less JavaScript, no Next.js upgrade churn, one dev server, and a CSP without inline-script exceptions.
**Depends on:** S7-T6, S7-T9 and S7-T7 merged (they change the same components); S7-T13 merged (its weights carry over to Fontsource). S7-T6 and S7-T13 are merged. **Order (user, 2026-12-17):** the Stripe/JWT comment PR, S7-T8, S7-T9, S7-T7, then S7-T15.
**Plan and parts:** `VITE-FRONTEND.md` (V1–V5). Each part is its own PR into `sprint-7`, titled `S7-T15 V<n>: …`. V1 → V2 and V3 in parallel → V4 → V5.
**Server side:** the hashed files move from `/_next/static/` to `/assets/`, so the server config changes in V1 (details in `private/HOSTING-AND-SECURITY.md`).
**Acceptance:** as in `VITE-FRONTEND.md`; no `next` package left; "Manual checks" for the user at 375 and 1280 px (fonts, images, first paint with JavaScript slowed or off, the 404 page).

## S7-T16. Due diligence: does AI assessment give meaningful insight? (boba + the user, M) — **closed: go (user, 2026-12-22)**, decided from the user's own check, without the study below; added by the user, 2026-12-06

**Part 1 only, after the go (user, 2026-12-22):** boba runs Part 1 below (no AI, no key) to learn how often the AI section would appear; Parts 2 and 3 are skipped. The numbers go to mochi, who adds them to `planning/AI-DUE-DILIGENCE.md`. If eligible findings are rare, the user decides whether S7-T1's rules change before it starts. **Keep all the data (user, 2026-12-22):** everything the run uses and produces is committed as JSON under `scripts/ai-eval/data/`: the PR list with how it was picked (repo, number, URL, merge commit SHA, fetch date), the raw GitHub responses as fetched (PR, changed files with patches, repository), our analysis output per PR, each R002/R012/R013/R015/R016 finding with its eligibility and the exclusion that stopped it, the payload as S7-T1 would cut it, and the summary numbers. Public PR data only, never a token. The script can rerun the counts from the saved files without calling GitHub. If the data would pass about 5 MB, boba asks mochi first. **Changed (user, 2026-12-22): the data is JSON Lines (`.jsonl`) in a private Hugging Face dataset, not in this repository.** The repo keeps the scripts, a small `summary.json` and a README line saying where the data lives ("a private Hugging Face dataset on the user's account", with no dataset ID or username). `scripts/ai-eval/data/` is gitignored. The user creates the dataset and runs the upload and download with Hugging Face's own CLI (`hf upload`, `hf download`) under their own login; no script and no agent handles a Hugging Face token. The dataset ID comes from an env variable (`AI_EVAL_DATASET`) where a script needs it. Hugging Face for now, Braintrust when needed (user, 2026-12-22): "we can also use both and switch or migrate, as needed." Hugging Face holds the data; Braintrust is for evaluating model answers (labelled sets, runs to compare, scores, ratings), as Part 2 would have needed. JSON Lines keeps the data portable between them.
**Why (user, 2026-12-06):** "we need a due diligence task that will be done to determine if we can actually get meaningful insight from ai analysis". The AI tasks (S7-T1 to S7-T5, D18) are on hold until this answers yes.
**The question:** for the five rules we'd send (R002, R012, R013, R015, R016), given only the flagged lines with ±5 lines of diff context, does Claude tell a reviewer something they didn't already get from the rule, and is it right?
**Role:** boba builds the harness and the data set; the user runs the Claude calls with their own key and rates the answers; mochi writes up the result. No app code changes.
**Files:** new `scripts/ai-eval/` (not part of the build or the deploy; Biome checks it): the data set as JSON, a harness script, a draft prompt. No tests (kimchi not needed).

**Part 1. How often would AI even be offered? (no AI, no key)**
- Run our own analysis over about 30 recent merged PRs from 5–6 popular public JS/TS repositories (picked for variety: a framework, a backend, a CLI, an app with auth). One run, spaced out; it uses our GitHub token and stays well inside GitHub's limits.
- Count per PR: findings by rule, how many are R002/R012/R013/R015/R016, how many would pass every S7-T1 exclusion (JS/TS file, no R003/R004/R007/R009 on the file, no secret match), and the payload size in bytes.
- If eligible findings are rare (e.g. under 1 PR in 10), say so: the feature would rarely appear, whatever its quality.

**Part 2 runs (user, 2026-12-23), adapted to "Ask Claude":** it tests the prompt we hand over (S7-T3's prompt), not an in-app verdict, and settles the context size (±5 or ±15 lines). Decisions:
- **Runs by script with the user's own Anthropic key, eval only** (user: "eval only"): the product still has no key. The key is read from the user's shell environment; no agent sees, handles or logs it; the script prints the expected cost first.
- **Braintrust** for the labelled set, the runs (one experiment each) and the user's ratings. The user creates the account and an API key; agents never sign in. Free plan (checked 2026-12-23): unlimited experiments and datasets, but **14-day retention** and one human-review score per project, so the ratings are one score (useful / obvious / wrong), and every run's results are also exported as JSONL to the private Hugging Face dataset, which stays the lasting copy.
- **Finding the cases is the main work:** Part 1's random sample had one product-code finding, and R002, R012 and R013 never fired. boba searches public repos for PRs likely to hit each of the five rules (bcrypt or hashing changes, JWT or auth middleware, crypto algorithms, `innerHTML`, redirects), runs our rules, keeps the hits, and fills gaps with hand-written cases marked as such. No test or fixture files (S7-T1 step 4a).
- **Title and description in the prompt (user, 2026-12-23):** the labels are judged against the snippet plus the PR's title and description, so cases the description settles (e.g. #14, sigi_agrisas#129) are relabelled before the user confirms.
- **Labels before any run:** boba proposes each finding's answer (`confirmed`, `likely-harmless`, `worse-than-rule`, `unclear-from-diff`) with a one-line reason; the user confirms or changes them; then the set is frozen in Braintrust and on Hugging Face.
- **Prompt:** S7-T3's plain-text prompt, with one eval-only line asking Claude to start each finding's answer with its verdict word, so a scorer can read it.
- **Measures and the bar:** as below; the go is already decided, so the result improves the prompt and the context window rather than deciding the feature.
- **Part 3 later** (user, 2026-12-23): decided after Part 2. **Dropped (user, 2026-12-26)** with S7-T27: the tools can't review a PR on a repo you don't own.
- **No change to the app.** Code in `scripts/ai-eval/` (the app can't import it, #207); one PR, then the user's runs; mochi writes the result into `AI-DUE-DILIGENCE.md`.

**Part 2. Is the AI's answer right and useful? (labelled set, the user's key)**
- **Data set:** 25–30 findings for the five rules, each a real snippet (flagged lines ±5 lines, as S7-T1 would cut it) with a known answer written down **before** any AI call: `confirmed`, `likely-harmless`, `worse-than-rule` or `unclear-from-diff`. Prefer real public PRs (security fixes, CVE patches, refactors that moved an auth check into middleware, crypto upgrades and downgrades, bcrypt cost changes, `innerHTML` with constant vs user input, `window.location` with a constant vs a query parameter). Hand-written cases only to fill gaps, marked as such. Aim for a mix: roughly a third harmless, a third real risks, a third where the diff alone can't tell.
- **Harness:** a script that reads the data set, sends each snippet with the draft prompt (the S7-T2 brief's prompt rules: diff only, answer "unclear" when the snippet doesn't show enough, never change severity, ~80-word explanation with line numbers) to `claude-opus-5-5` with structured output, and writes a results file: verdict, explanation, refusal, tokens. It reads the key from an environment variable in the user's own shell; **agents never see or handle a key**, and the script never logs it. Confirm SDK calls against the docs. It prints the expected cost before it starts (a few dollars at most).
- **Runs** (the user, one command each): (a) ±5 lines of context, as briefed; (b) ±15 lines, to see whether more context turns "unclear" into answers (still under 10 KB?); (c) run (a) a second time, to see whether verdicts stay the same.
- **Rating:** the user rates each explanation: *useful* (tells a reviewer something the rule didn't), *obvious* (correct, but adds nothing to the rule's message), *wrong or misleading*. boba prepares a table to fill in.

**Direction (user, 2026-12-12):** full AI reviewers such as Bugbot (Cursor, now Grok Build) and Greptile see the whole codebase, and we're expected to lose to them on review quality: "This is expected and true. The purpose is to show user better information." The likely shape is to **hand our deterministic findings to those tools as context** ("sending the grok/greptile with information to help analysis is the correct move"), rather than compete with a built-in AI verdict. Part 3 tests that.

**Part 3. Benchmark against AI reviewers (the user, with boba's preparation)**
- **Tools (checked 2026-12-12):** Greptile's free Starter tier (1 developer, 50 credits a month, a base review is 1 credit; free for qualifying non-commercial OSI-licensed projects). Bugbot has no free tier (usage-based on a Cursor/Grok plan, about $1.00–1.50 per review), so it's optional and only if the user wants to pay for a few reviews.
- **Setup:** both install on repos you own, and neither page says it can review an arbitrary public PR. boba prepares a test repo plan: recreate 8–10 of Part 2's PRs (the base commit plus the PR's changes as a new PR) in a private or test repo owned by the user. The user installs the tools and opens the PRs; agents never sign in to these services or handle their accounts.
- **Run A:** each tool reviews each PR as is. Record whether it catches what the labelled answer says, and what it adds.
- **Run B:** the same PRs with our findings added as context (e.g. in the PR description or a comment, in the form boba proposes: rule, file, lines, message). Record whether the review gets better: more risks found, fewer misses, or better explanations.
- **Measures:** per PR, caught / missed / wrong for our rules alone, Claude on our payload (Part 2), each tool alone (A) and each tool with our findings (B); credits or dollars spent.

**Measures in the write-up**
- Accuracy against the written-down answers, per rule and overall, not counting `unclear`.
- **Confidently wrong:** a `likely-harmless` verdict on a real risk, the most dangerous failure. Listed one by one.
- `unclear` rate at ±5 and at ±15 lines.
- Consistency between the two ±5 runs.
- Refusals (security code can trigger them) and invalid output.
- The user's useful / obvious / wrong counts.
- Tokens and cost per finding and per PR; time per call.
- Part 1's frequency numbers.

**Go / no-go (proposed by mochi; the user decides):**
- **Go** if: accuracy at least 80% on answered findings; no more than 1 confidently-wrong "harmless" verdict on a real risk; `unclear` under 40% at the context size we'd ship; at least half the explanations rated *useful*; eligible findings appear in a meaningful share of PRs.
- **Reshape** if quality is good only with more context (e.g. ±15 lines): change S7-T1's window and the 10 KB cap before resuming. Or if only some rules do well: send only those.
- **Reshape to context for AI reviewers** (user's likely direction, 2026-12-12) if Run B shows our findings make an AI reviewer better: replace the built-in Claude call (S7-T2, S7-T4) with an export of our findings in a form AI reviewers take as context, and keep copy and download (S7-T27, D21).
- **No-go** if: accuracy or usefulness is well below the bar, or confidently-wrong verdicts appear, or eligible findings are rare. Then the AI tasks are dropped, and D18 and the D2 pages stay in `design/` as a record.

**Deliverable:** a PR into `sprint-7` with `scripts/ai-eval/` (harness, data set with sources, the empty rating table, the Part 3 test-repo plan); Part 1's numbers go to mochi by message (PR descriptions stay under 3 sentences); then, after the user's runs, boba sends the raw results to mochi, who writes `planning/AI-DUE-DILIGENCE.md` with the measures, examples of good and bad answers, and the recommendation for the user's decision.
**Acceptance:** the data set's answers are written down before any AI run (in the PR before the user runs it); the harness runs with one command and a key from the environment; no key in the repo, in logs or in any agent's session; no browser.


## S7-T17. R015: `mailto:` and `tel:` literals are safe (boba, S) — **go (user, 2026-12-12)**; proposed by boba, 2026-12-08
**Problem:** R015's safe targets are only relative paths, `?`, `#` and `http(s)://`, so any other string literal is flagged. `window.location.href = "mailto:support@example.com"` and `"tel:…"` are false alarms: they can't run script, and they're common.
**Depends on:** #136 merged (same file, `lib/diff/regex/navigation.ts`).
**Scope**
- Add `mailto:` and `tel:` to the safe URL starts in `UNSAFE_VALUE`, as an exact list, for **plain string literals only**. `javascript:` and dynamic values (`"mailto:" + x`, a template with `${}`) stay flagged.
- `file:` stays flagged: it can't run script, but browsers block navigation to it from a web page, so the warning still catches a bug.
- Written with `verboseRegex` (CODER.md §13); the regex keeps its RX number(s), which the user removes on review.
**Docs (mochi, on merge):** `docs/DESIGN-DECISIONS.md` ("a plain relative or `http(s)` string literal") add `mailto:` and `tel:`. KNOWN-LIMITATIONS has no entry for this false alarm, so nothing to remove there.
**Acceptance:** the cases below; `npm run check`, tsc and the R015 tests pass.
**Tests (kimchi, after merge):** `mailto:` and `tel:` literals (double, single and backtick quotes without `${}`) aren't flagged; `javascript:`, `"mailto:" + x`, a template with `${}` and `file:` still are.

## S7-T18. R016: HTML injection in `.vue` and `.svelte` files (boba, S) — after #139 merges; added by the user, 2026-12-08
**Why:** the JS/TS gate (`core.ts`, `scanCodePatterns = JS_TS_FILE_PATTERN.test(filename)`) skips every code-pattern rule on `.vue` and `.svelte` files, so an `innerHTML` write in their `<script>` block or a raw-HTML directive in their template is never reported. A clean report then reads as "no HTML injection" when the file wasn't checked. Both frameworks escape output by default, so these opt-outs are exactly what a reviewer should see. Decided 2026-11-23 (TESTING.md known gaps); the user approved building it on 2026-12-08 ("we'll run them on .vue and .svelte").
**Depends on:** #139 merged (it moves `DANGEROUS_CODE_PATTERNS` to `lib/diff/regex/dangerous-code.ts`, which S7-T18 builds on).
**Scope**
- On `.vue` and `.svelte` files, run **only R016's HTML-injection patterns**: the `.innerHTML`/`.outerHTML` write (RX-021) and `document.write`/`writeln` (RX-022). The rest of R016 (`eval`, `new Function`, `child_process`, `exec`/`spawn`, `dangerouslySetInnerHTML`) and every other code-pattern rule (R002, R012, R013, R015) stay off for these files, as today.
- Two new patterns, for these files only:
  - Vue `v-html`: the attribute with a value, e.g. `<div v-html="body">`. Not `v-htmlx`, not the word in text.
  - Svelte `{@html …}`: e.g. `<div>{@html body}</div>`.
- Split `DANGEROUS_CODE_PATTERNS` so the HTML-injection subset is its own list that both paths reuse; don't copy patterns. The new patterns live in `lib/diff/regex/<topic>.ts`, written with `verboseRegex`, each with a numbered comment (next free RX numbers; CODER.md §13). Moving RX-021/RX-022 is optional; if they move, they're converted under the same rules (behaviour unchanged, numbers kept).
- Findings are R016 with its severity (high) and its message, so the UI needs no change. Line numbers and stable IDs as for any R016 finding.
- The gate change is limited to these two extensions (match on the file name, any case). Other non-JS/TS files keep skipping code patterns.
**Out of scope:** Vue's `:innerHTML` / `v-bind:innerHTML` binding, which is the same sink as `v-html`; add it only if the user asks. Telling a `<script>` block from template or `<style>` lines: the patterns run on every changed line of the file.
**Acceptance:** the 4 `it.fails` cases in `rules.R016.test.ts` would pass (kimchi flips them after merge); `rules.js-ts-scope.test.ts` still passes (other rules still skip these files); `npm run check`, `npx tsc --noEmit` and the tests for changed files pass.
**Docs (mochi, on merge):** AGENTS.md Language Scope and `docs/DESIGN-DECISIONS.md` (code-pattern rules are JS/TS-only, except R016's HTML-injection check, which also runs on `.vue`/`.svelte`); README rule table (R016 scope); `docs/DESIGN-DECISIONS.md`; remove the TESTING.md known-gap row; KNOWN-LIMITATIONS: in `.vue`/`.svelte` only the HTML-injection part of R016 runs (`eval` and the other R016 sinks aren't checked there).
**Tests (kimchi, after merge):** turn the 4 `it.fails` into normal tests; `v-html` and `{@html}` matches and near misses (`v-htmlx`, plain text mentioning v-html without `=`, `{html …}`); an `eval(` and an `exec(` line in a `.vue` file aren't flagged; R015 and R002 still skip `.vue`/`.svelte`; `.VUE` (upper case) is checked; the finding is R016 with severity high.

## S7-T19. Security hardening (boba, XS) — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S7-T20. Overall request budget (boba, XS–S) — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S7-T21. Analysis timing and regex check (boba, then kimchi; S) — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## JS/TS-only findings: other changed files become "you may want to look" notes (user, 2026-12-11)
**Direction (user, 2026-12-11):** "Our original intent was to scan js/ts and focus on those two; we decided that we won't be adding any additional work for infra, config or other types of scanning. Just flagging these file types are changed; marking them as 'by the way, you may want to take a look at that file' and not representing it as a risky pattern is the direction we want to take. If this results in a rule being retired, I'm fine with that." On secrets in `.env`: "If someone is committing .env and humans don't take a look for manual review, it's their loss. That's not the job of this project." The basic layer for config, DevOps and infrastructure files goes. Design first: the user wants to see the note before any frontend change (D19).

**Proposed split (mochi's reading; the user can still move a rule):**
- **Retired, IDs not reused:** R003 and R004 (migrations), R005 (dependency manifests, including `package.json`), R009 (production configuration), R018 (script permission change). Their files get a note instead.
- **R007 (secrets): JS/TS files only, quoted values only** (the "code" file kind; user's "code only" answer to boba, 2026-12-11). No secret findings in `.env`, YAML, shell or any other non-JS/TS file. **This includes the token-format rules** (`ghp_`, `AKIA`, `sk_live_`, private key headers, JWT): a token pasted into a workflow YAML or a README is no longer flagged (user, 2026-12-11, asked: "JS/TS only").
- **Path rules R001 (auth files), R010 (test files removed) and R014 (security-sensitive path) are gated to JS/TS files** (user, 2026-12-11; raised by boba). Today they run on any file, so `auth/login.py` or `security/policy.yaml` gives a finding; after S7-T22 such files go on the "look at these files" list instead.
- **Stay as they are:** R002, R012, R013, R015, R016 (JS/TS code). R008 stays unimplemented.

**Order:** D19 (galbi) can start now. S7-T22 (boba) after #144 merges. S7-T23 (boba) after S7-T22 merges. S7-T24 (takoyaki) after D19 and S7-T22 merge. **S7-T22 and S7-T24 reach `main` in the same release** (the user merges), so findings never disappear without the note.

## S7-T22. JS/TS-only findings and the "look at these files" list (boba, M) — **merged (#145, #146, 2026-12-11); docs done 2026-12-12**; added by the user, 2026-12-11
**PR #145 (open, 2026-12-11).** Decisions in the PR, from the user (2026-12-11):
- Non-JS/TS files are "Not scanned" with a new `UnscannedReason`, `not-js-ts`, never counted as None (`docs/DESIGN-DECISIONS.md` holds). Placeholder UI label "Not JS/TS" until D19/S7-T24 settle the copy.
- JS/TS files appear on the list only as `config` or `migration` (e.g. `next.config.js`, a knex migration), never as script, auth, security or tests.
- Field: `analysis.filesToReview: { filename, kind, change?, likelyPermissionChange? }[]`, one entry per file per kind. `change` ('added' | 'modified' | 'deleted') only for `migration`; `likelyPermissionChange` only for `script`. Kinds as listed below.
- The Database and Configuration Affected Areas are removed: `AffectedArea` is now auth | tests | security.
- New RX-121 to RX-125: CI and infrastructure paths in `lib/diff/regex/paths.ts`. The PR body lists retired, changed (RX-093, RX-097, RX-100) and moved regexes.
- **Tests:** about 54 fail and 35 suites don't load (the shared fixture imports the deleted `dependency.ts`). The user agreed that kimchi opens a test PR against boba's branch, before the merge, so #145 merges with green tests (an exception to the usual order).
- **`script` kind (user, 2026-12-11, in review):** only shell extensions and extension-less files in `bin/`, `scripts/`, `.husky/`, `.githooks/`, plus likely permission changes. A file such as `scripts/deploy.py` isn't listed and stays only "Not scanned" ("the JS/TS rule still holds").
- **Review (banh-mi, 2026-12-11, at 29e0ab3):** no blockers. Two fixes in the PR at the user's request: `NOT_SCANNED_REASONS` placeholder mentioning not-JS/TS instead of "(binary or no diff)" (final copy in S7-T24), and secret-rule comment examples that used `.env`, YAML or shell.
- **Manual checks for the user** (`npm run dev` on the PR branch after boba's fix; PR calcom/cal.diy#24207): (1) no findings for `.env.example`, the Prisma `migration.sql` or `apps/web/package.json`, and no Database or Configuration group in Affected Areas; (2) those files are "Not scanned" with the label "Not JS/TS", none counted under None; (3) the "N files weren't scanned (…)" sentence mentions not-JS/TS ("binary or no diff" means the fix hasn't landed); (4) `/api/pr/analysis` contains `filesToReview` (not shown in the UI until S7-T24).
- **Review closed (banh-mi, 59ce62b):** both fixes in; the placeholder reads "(binary, no diff or not JS/TS)" (that's the expected text in manual check 3).
- **Tests: #146 (kimchi) into `sprint-7-t22`**; #145 and #146 merge together. Removed R007 tests for the Dockerfile legacy `ENV` form, YAML `password-prod:` and unquoted shell flags (those files aren't scanned); their entries in `docs/KNOWN-LIMITATIONS.md` go on merge.
- **Low severity stays** (user, 2026-12-12): R001 and R014 become low in S7-T25.
- **RX changes in #145 (boba, 2026-12-12):** retired RX-062, RX-074, RX-076, RX-077 to RX-081, RX-085, RX-086, RX-089 to RX-091 (also the un-numbered R005 patterns, `PROD_CONFIG_CHANGE_PATTERNS`, `SHELL_QUOTE`). Changed, number kept: RX-093 (`LITERAL_AFTER`, code only), RX-097 (one `GENERIC_SECRET_RULE`), RX-100 (one rule per name). Moved to `lib/diff/regex/paths.ts`, no number: `ENV_FILE_PATTERN`, `REQUIREMENTS_FILENAME_PATTERN`, `OPTIONAL_SUFFIX`. New in `lib/diff/regex/paths.ts`: RX-121 GitHub Actions workflow folder, RX-122 terraform/k8s/kubernetes/helm folder, RX-123 docker-compose file, RX-124 Terraform extension, RX-125 Helm chart file under `charts/<name>/`.
- **Expected on calcom/cal.diy#24207:** before, high with 4 findings (R009 ×2, R003, R005); after, 0 findings, 5 files not scanned ("Not JS/TS") and 5 `filesToReview` entries.
- Out of date after #145: `app/components/landing/samples.ts` counts R003/R005 findings, so the landing sample numbers are wrong. Fixed in S7-T24.
Replaces boba's task A (splitting `LITERAL_AFTER` into code, config and shell files): with code only, there's one kind and nothing to split.
- Remove R003, R004, R005, R009 and R018: their detection code, their regexes (tell mochi the RX numbers retired) and their rows in `RISK_RULES`. Retired IDs are never reused (like R006, R011, R017).
- R001, R010 and R014 (`lib/diff/categorize.ts`: `detectAuthChanges`, `detectTestChanges`, `detectSecurityChanges`) run only on JS/TS files.
- R007 runs only on JS/TS files (`JS_TS_FILE_PATTERN`) and only on quoted values; its value rules (token formats) too. Remove the config and shell kinds from `LITERAL_AFTER`, `SECRET_FILE_KINDS` and the rule builders; keep a single regex if one remains.
- **New in the analysis response:** the changed files that aren't JS/TS source and that a reviewer may want to open, each with a kind. Proposed kinds: `migration` (added, modified or deleted; say which), `dependencies` (manifests and lockfiles, by basename as R005 does today), `env` (`.env*`), `config` (Dockerfile, build config, production config files), `ci` (`.github/workflows/**`), `infrastructure` (docker-compose, Terraform, Kubernetes, Helm), `script` (shell and the R018 paths; "likely a permission change" when there's no content change), `auth`, `security` and `tests` (non-JS/TS files the R001, R014 and R010 path checks would have matched; `tests` for removed test files). Path checks only, no content scanning, no severity. Field name and shape: boba proposes in the PR (e.g. `analysis.filesToLook: { filename, kind, note? }[]`), with a Zod schema in `lib/schemas/`. galbi's D19 uses the same kinds; tell mochi if they change.
- Affected Areas: Database and Configuration came from R003, R004 and R009 and will be empty. Remove them from the API, or say in the PR what D19 decided.
- The current UI must still build and show the results (the new field can go unused until S7-T24).
- The AI payload code (S7-T3, on hold) doesn't exist yet; nothing to change there.
**Conflict-prone files:** `lib/diff/core.ts`, `lib/diff/util/risk-scoring.ts`, `lib/schemas/pr-analysis.ts`, `lib/types/pr/metadata.ts`.
**Acceptance:** `npm run check`, `npx tsc --noEmit` and the tests for changed files pass. The PR lists every retired rule and RX number, and shows the before/after findings for one real public PR that touches `.env`, a migration and `package.json`.
**Tests (kimchi, after merge):** remove or rewrite the tests for retired rules; R007 gives nothing on `.env`, YAML and shell but still flags quoted secrets in JS/TS; each note kind with a path example; Zod schema.
**Docs (mochi, on merge):** AGENTS.md Language Scope and `docs/DESIGN-DECISIONS.md`; `docs/KNOWN-LIMITATIONS.md` (remove the retired rules; R007 now JS/TS only); `docs/RULES.md`; `REGRESSION-TESTS.md`.

## S7-T23. R007 name rules as data instead of 102 long regexes (boba, M) — merged (#167, 2026-12-17); added by the user, 2026-12-11
**Why (user, 2026-12-11):** today each name rule (RX-100) is one regex of about 600 characters combining the type-alias lookbehind, the start-of-name lookbehind, `[\w.]*` + name part + rest of name, `ASSIGNMENT` and `LITERAL_AFTER`, built per keyword × file kind: 102 regexes. The user calls this an anti-pattern. Its own PR, separate from S7-T22 (user, 2026-12-11).
- One regex finds `name = value` pairs and captures the name and the value.
- Plain code checks the name against plain lists: lower-case it, `.` → `_`, then `includes`, `endsWith` or `split('_')`. Named rules become data, e.g. `{ name: 'GITHUB_TOKEN', parts: ['github_token', 'gh_token'] }`. The type-alias check becomes a plain test on the word before the name.
- The captured value is tested with `LITERAL_AFTER` (one kind after S7-T22). `NOT_PUBLIC_KEY` becomes a `startsWith` list.
- **Call sites in `lib/diff/constants/secret/rules.ts`:**
  - The eight named rules, RX-107 to RX-114, call `assignedNameRules` with verboseRegex name parts. They become plain data.
  - RX-113 (`SLACK_TOKEN`, `slack[_.](?:\w+[_.])?token`) allows any words between `slack_` and `token` (e.g. `slack_bot_token`). It doesn't fit a plain list, so it gets its own small check ("starts with `slack_` and ends with `_token`"), and the comparison must cover it.
  - RX-115 to RX-117 (`KEYWORD_RULES`: ssh, password, apiKey) go through `keywordRules` and `sshKeywordRules`. They already use plain keyword lists; only the builders change.
  - The value rules RX-101 to RX-106 are out of scope: they're format regexes, not name rules.
- `escapeKeyword`, `assignedNameRules` and the `core` / `afterCore` parameters go away. If any part stays, `core` is renamed `namePart`. The rule is described as "a secret-sounding name assigned a hard-coded value" (RX-100's current "a name that contains `core`" is misleading).
- **It changes how matching works, so per CODER.md §13 it's a briefed change with a check:** run old and new on the R007 tests and on a generated set of a few thousand lines, run once. Results must be identical; list any difference in the PR for the user.
**Acceptance:** standard checks pass; the comparison result is in the PR.
**Tests (kimchi, after merge):** name matching per rule, including `slack_bot_token`; the type-alias case.
**Docs (mochi, on merge):** CODER.md §13 if a new pattern for list-based checks emerges.
**Built in #167 (boba, 2026-12-16):** old and new give identical results on 6,000 seeded generated lines (every rule name and spelling, type aliases, each assignment form and value kind, public SSH keys, several pairs per line), for each detector and the combined report: 0 differences. Beyond the brief:
- `ASSIGNED_NAME` (`lib/diff/regex/secret/names.ts`, new, no number) captures the name in a lookahead, so it doesn't consume the value and a name inside a value is still found.
- **Slack stays a small regex on the name** (`SLACK_TOKEN_NAME`, keeps RX-113): a "starts with `slack_`, ends with `_token`" list check would match `slack_b.x_token`, which the old rule doesn't.
- **Keyword rules match the keyword as written** (`api.key` and `api_key` stay separate), so the finding names the same keyword; only the named rules read `.` as `_`.
- **`GENERIC_SECRET` (RX-097) is unchanged** and runs after the named rules: its `\b` start differs from a whole-name check, so as data it would change results.
- **`LITERAL_AFTER`'s quote is a named group** (`\k<quote>`), so it fits in one regex with the name and value groups; RX-093 keeps its number.
- **RX retired:** RX-100 and RX-107 to RX-117, except RX-113 (now `SLACK_TOKEN_NAME`). POLISH-TASKS "Still numbered" list on merge.
- **Tests (kimchi, after the code passes):** `regex.backtracking.test.ts` "collects the rule regexes" reads `.regex` from `SECRET_NAME_RULES`/`KEYWORD_RULES`, which are data now (the one failing test, and tsc errors there); plus the brief's name-matching tests, including `slack_bot_token` and the type alias.

## S7-T24. Show the "look at these files" list (takoyaki, S–M) — merged (#163, 2026-12-16, with the S7-T31 specs); added by the user, 2026-12-11
Recount `severityCounts` in the landing samples too: R001 findings are low after S7-T25 (boba). Build D19's design with `analysis.filesToReview` from S7-T22 (#145), and replace the "Not JS/TS" placeholder label for the `not-js-ts` unscanned reason with D19's copy. Update the landing samples (`app/components/landing/samples.ts`), which count R003/R005 findings. Remove anything in the UI that only showed the retired rules (e.g. empty Affected Areas). Neutral styling, as D19 has it: these aren't findings. Ships to `main` in the same release as S7-T22.
**Acceptance:** standard checks; "Manual checks" note for the user (a PR touching `.env`, a migration and `package.json`; what the list shows at mobile and desktop widths).
**Tests (kimchi, on the PR branch after review):** rendering per kind; no list when there are no such files.
**Built in #163 (takoyaki, 2026-12-15; beyond D19):**
- **Placement:** the card sits right above Changed files. Blast radius is still inside the summary until S7-T9 moves it, so D19's "between Blast radius and Changed files" comes with S7-T9.
- **Kinds:** with 10 files or fewer, a file with several kinds shows every kind as a pill. In groups, a migration shows Added/Modified/Deleted, a script "Likely a permission change", and any other kind "also <kind>". Rows are ordered by first kind, then path.
- **Not scanned reasons:** when counts tie, the order is not JS or TS, binary, no diff.
- **Landing samples:** R003 and R005 removed and R001 now low, so 3 findings each. Their migration and `package.json` are Not scanned and in no Files by severity bar (6 of 8 and 7 of 9 files in bars). The samples show no Not scanned line (open question for the user).
- **Shared `PILL` class** (`surfaces.ts`), also used by the blast radius level badge.

## S7-T25. Severity rebalance: R013 medium, R001 and R014 low (boba, XS; kimchi tests) — **merged (#148 with tests #149, 2026-12-12)**; added by the user, 2026-12-12
**Why (user, 2026-12-12, raised by kimchi):** after S7-T22, six of nine rules were high and none low. R013 fires on any hashing call (e.g. a new `bcrypt.hash(pw, 10)`); R001 and R014 are path-only signals, and `auth/` gave medium while `security/` gave high.
- `lib/diff/util/risk-scoring.ts`: R013 high → medium; R001 medium → low; R014 high → low. No other change (R007 critical; R002, R012, R015, R016 high; R010 medium). Result: 1 critical, 4 high, 2 medium, 2 low. Low stays in the UI.
- R008 is redefined in S7-T26, not here.
**Tests (kimchi):** severity tests for R001, R013, R014; UI tests that expect High for `src/security/legacy.ts`; remove the made-up R000 low finding from the UI fixtures.
**Docs (mochi, on merge):** `docs/DESIGN-DECISIONS.md`, `docs/RULES.md`.

## S7-T26. Size: R008 review size for the PR, largest file in blast radius (galbi D20, boba, takoyaki; M) — merged (backend #164, 2026-12-15; UI #166, 2026-12-17); added by the user, 2026-12-12
**Why (user, 2026-12-12):** size matters in two ways. "PR-level line counts drive review risk, while single file line counts drive blast radius (how much breaks in production if a bug slips through)." Review effectiveness drops with size (SmartBear/Cisco study, Google engineering practices): under 100 lines reviewers catch most bugs; 100–200 is the sweet spot; at 200–400 fatigue sets in; over 400 reviewers skim. A large PR isn't a risky pattern, but it makes a thorough review less likely, so it raises risk (user).
**What counts as a changed line (user, 2026-12-12), for both measures:** JS/TS lines added plus deleted, leaving out:
- generated files such as lockfiles (already outside JS/TS, plus blast radius's existing exclusions: snapshots, assets, no-patch files);
- boilerplate and fixture data: fixture and mock folders (`fixture/`, `fixtures/`, `__fixtures__/`, `mock/`, `mocks/`, `__mocks__/`; user, 2026-12-12: "add patterns like mock(s)/"), i18n and locale files (`i18n/`, `locales/`, `translations/`); JSON is outside JS/TS already; config files (`*.config.{js,ts,mjs,cjs,mts,cts}`, e.g. `eslint.config.js`, `tailwind.config.ts`) and Storybook stories (`*.stories.*`) (user, 2026-12-12). Other data arrays in ordinary code (route tables, constants, lookup tables) can't be told apart by path and still count (a known limitation: they can only overstate size, never hide a risky pattern);
- mechanical formatting changes (Prettier or Biome): a deleted line and an added line in the same hunk that are equal once whitespace, quote style, semicolons and trailing commas are ignored aren't counted;
- test files (the R010 test path patterns): "300 lines of repeating tests covering edge cases don't add high risk."
**R008, review size (PR level, a finding):** the ID R008 is kept and redefined; "more than 500 lines" goes. One finding for the whole PR, by the user's bands: under 100, no finding; 100–199 low; 200–400 medium; over 400 high. It raises the PR's overall label like any finding. Findings are per file today, so this is the first PR-level finding: D20 designs where it shows; the API carries it outside the per-file lists (boba proposes the shape).
**Largest file (blast radius):** a third blast-radius measure next to files and modules: the JS/TS file with the most counted lines, named. Levels (user, 2026-12-12; named like the other blast-radius measures, user 2026-12-15, D20): up to 100 Contained, 101–400 Moderate, over 400 Wide; the overall blast-radius level is the highest of its measures. Why (user): large edits in one file often mean a class or module does too much (more unintended side effects), they make merge conflicts with teammates in the same area more likely, and they overload the reviewer.
**Tests (kimchi):** each band edge (99/100, 199/200, 400/401) for R008 and (100/101, 400/401) for the largest file; each exclusion (lockfile, fixture folder, mock folder, config file, stories file, locale file, formatting-only hunk, test file).
**Docs (mochi, on merge):** `docs/DESIGN-DECISIONS.md`, `docs/RULES.md` (R008 implemented), TESTING.md (the R008 note), KNOWN-LIMITATIONS (data arrays in ordinary code count; whitespace inside strings reads as formatting; a line moved within a hunk reads as formatting, since pairs match anywhere in the hunk: swapping `validateInput(req)` and `saveToDb(req)` counts 0 lines instead of 2; kept as is, user 2026-12-15).
**Backend in #164 (boba, 2026-12-15; takoyaki builds the UI from it):**
- **API:** `analysis.reviewSize = { lines, severity | null }`. R008 isn't in `aggregate.findings`, `fileSeverity` or `fileSeverityCounts` (no file carries it). It counts in `totalFindings`, `severityCounts`, `ruleCounts` (R008, "Review size", count 1) and `overallSeverity`, so the summary, severity bar and overall level need no frontend math; Risk indicators renders the row from `ruleCounts` plus `reviewSize.lines`, with "Whole PR" for the count. `blastRadius.largestFile = { filename, lines, level } | null`, null when no JS/TS file has counted lines ("No JS/TS lines to count"). The overall blast level is the highest of the three measures.
- **Test paths** use R010's `TEST_PATHS` (`isTestPath`, which also covers fixture folders).
- **Formatting pairs:** a deleted and an added line in the same hunk that are equal once all whitespace, `"`→`'`, `;` and trailing commas are ignored. Whitespace inside strings is ignored too, so `'a b'`→`'ab'` reads as formatting (a small undercount; KNOWN-LIMITATIONS on merge).
- **Ties:** the largest file goes to the first name in case-insensitive order.
- **Files without a patch aren't counted, with no fallback (user, 2026-12-15):** GitHub leaves out the patch for very large diffs, so such a file counts 0 lines in R008 and the largest file; "It shouldn't even be analyzed in the first place." KNOWN-LIMITATIONS on merge.
- **`RISK_RULES` R008** is now "Review size" with severity low (the lowest band; the real severity comes from the bands).
- **New regexes, no numbers (user, 2026-12-15; RX-126 to RX-130 removed in 3eba922):** fixture/mock folder, locale folder, tool config file, stories file (`lib/diff/regex/review-size.ts`), trailing comma (`lib/diff/regex/formatting.ts`).
- **Tests (kimchi, 2b51dd4):** `rules.R008.test.ts` (bands and aggregate), `review-size.test.ts` (what counts), `blast-radius.largest-file.test.ts`, plus schema tests for `reviewSize` and `largestFile`. For the TESTING.md R008 note on merge.
- **UI (takoyaki, 2026-12-16):** "No JS/TS lines to count" covers both a PR with no JS/TS and one whose JS/TS lines are all excluded (tests, config, fixtures, formatting), as D20's `size-states.html` labels it. The Blast radius help text waits for S7-T7. Built in #166: the R008 row is a plain inset row, not expandable, since no file findings sit under it.

## S7-T27. "Get an AI review": our findings as context, and where to get one (galbi D21, boba, takoyaki; S) — **dropped (user, 2026-12-26)**: Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste; kept as a record; added by the user, 2026-12-12
**Why (user, 2026-12-12):** full AI reviewers such as Greptile and Bugbot will review better than we can; our job is better information. Point users to them and hand them our findings as context, so they can run those tools themselves. Goes ahead only if S7-T16 Part 3 (Run B) shows our findings improve their reviews; if so, it replaces the built-in Claude call (S7-T2, S7-T4).
- **Copy findings as context:** one button copies our findings as plain text an AI reviewer can take from a PR comment or description: rule, file, line numbers, message, severity, plus one line saying they come from deterministic rules. No code beyond the flagged lines, and nothing the AI payload exclusions forbid (secrets, matched hunks). Format from Part 3's Run B, whichever worked best.
- **Links:** plain text links to Greptile and Bugbot, each with one neutral line on cost as checked at build time (2026-12-12: Greptile free tier 50 credits a month and free for qualifying open-source projects; Bugbot paid, about $1.00–1.50 per review). No logos, no tracking parameters, no wording that suggests a partnership. A note that they're separate services with their own terms and pricing.
- **Limit, stated on the page:** these tools are installed on repositories you control, so this helps on your own repos, not on someone else's public PR.
- **Data:** boba adds the text format (or the frontend builds it from the analysis response; boba proposes). No new GitHub calls.
**Design first:** D21 (galbi). Then takoyaki builds; kimchi tests the copied text and the links.
**Docs (mochi, on go):** `docs/DESIGN-DECISIONS.md` (Planned features → shipped), `docs/FEATURES.md`.

## S7-T28. Fixture PRs for manual checks (kimchi, S) — done (13 PRs, 2026-12-16); added by the user, 2026-12-15
**Why (user, 2026-12-15):** manual checks need PRs with known contents. Borrowed PRs from other projects change or disappear, and each check means hunting for a new example. The user created the public repo **`paulleephp/pr-intelligence-fixtures`** (empty) for this, with kimchi driving it.
**How:** one branch and one open PR per scenario, never merged, so the PR stays analyzable. Each PR's description says, in a line or two, what the app should show for it. A README in the fixtures repo lists every PR with its link and expected result (kimchi writes it; the "only mochi edits .md" rule covers this repo, not that one). Seed `main` with a small JS/TS app (a few files under `src/`, a `package.json`, a test folder) so the PRs have something to change.
**Fake data only:** no real secrets, names or hosts. `.env` values must read as fake (`EXAMPLE_KEY=not-a-real-key`), so GitHub's secret scanning doesn't flag them. Keep in mind that a fixture meant to trigger R007 has to look like a secret to our rules without being one.
**First scenarios (for #163, S7-T24):**
1. **Mixed:** one JS/TS file plus a `.env` file, a migration and a `package.json` change. Expected: "Files to look at (3)" above Changed files; those three are "Not scanned" with "Not JS or TS" on hover.
2. **Many:** 12–15 non-JS/TS files of mixed kinds (configs, a CI workflow, a Dockerfile, lockfiles, a script whose only change is its permission, and one file with two kinds). Expected: closed groups by kind with counts, "also <kind>", "Likely a permission change".
3. **JS/TS only:** expected: no "Files to look at" card.
4. **No findings, mixed Not scanned reasons:** a binary image, a non-JS/TS file and a file with no diff (a rename). Expected: "3 files weren't scanned (…)" with each reason counted.
**Then, for S7-T26 (the UI part):** PRs at the R008 band edges (99/100, 199/200, 400/401 counted JS/TS lines) and the largest-file edges (100/101, 400/401), one with only excluded lines (tests, fixtures, a formatting-only change), and one with no JS/TS lines ("No JS/TS lines to count"). Combine edges where one PR can show two.
**Access:** agents push through the shared GitHub App. If the App isn't installed on the new repo, kimchi tells mochi, and the user installs it; no personal tokens.
**Acceptance:** scenarios 1–4 open, each with its expected result, before the user's #163 checks if possible; the S7-T26 ones before takoyaki's S7-T26 UI PR. kimchi sends mochi the list of PR links; mochi adds a "Fixture PRs" section to TESTING.md pointing to the fixtures README.

## S7-T29. GitHub App token helper for agents (boba, XS) — merged (#165, 2026-12-16); added by the user, 2026-12-16
**Why (user, 2026-12-16):** agents are meant to push through the shared GitHub App, but nothing makes an App token, so they've been pushing with the user's own `gh` login. The user installed the App on `pr-intelligence-fixtures` (S7-T28) and chose a helper over handing out tokens.
**What:** a small script, `scripts/gh-app-token.mjs` (Node, no new dependency if `node:crypto` can sign the RS256 JWT), that reads `github_app.app_id`, `installation_id` and `private_key_path` from the local `agents.yaml` (main checkout), makes an installation access token and prints only the token. Agents use it as `GH_TOKEN=$(node scripts/gh-app-token.mjs) gh …`, and for git over HTTPS through the same token (document the exact push command).
**Rules:** the script holds no secret and prints nothing but the token. Never log, commit or copy the key or a token; no token in a file, a commit, a PR or a message. Errors name the missing field, not its value. Tokens last an hour; make a new one per session or push.
**Acceptance:** `npm run check` passes; boba shows it works with one read call (e.g. `gh api /installation/repositories`) and reports which repos the installation covers, not the token. mochi then adds the usage to AGENTS.md "Identity", and kimchi uses it for S7-T28.
**Built in #165 (boba, 2026-12-16):** the installation covers `pr-intelligence` and `pr-intelligence-fixtures` (boba's read call; the push and PR went through the App token). `agents.yaml` is found at `$AGENTS_YAML`, else in the main checkout (via `git rev-parse --git-common-dir`), so it works from any worktree. A relative `private_key_path` resolves against `agents.yaml`'s folder, and `~` works. No YAML dependency: it reads only the indented lines under `github_app:`. Errors name the field or the file problem, never a value. No tests (a dev tool that calls GitHub). Usage, for AGENTS.md "Identity" on merge:
- gh: `t=$(node scripts/gh-app-token.mjs) && GH_TOKEN=$t env -u GITHUB_TOKEN gh …`
- push: `t=$(node scripts/gh-app-token.mjs) && GH_TOKEN=$t git -c credential.helper= -c credential.helper='!f() { echo username=x-access-token; echo "password=$GH_TOKEN"; }; f' push origin HEAD:<branch>`. The `&&` stops when the helper fails; an empty `GH_TOKEN` would fall back to the user's login (banh-mi; fixed in debe149). The empty helper turns off the macOS keychain and git-credential-manager, so the token isn't stored and the user's login isn't used.

## S7-T30. Playwright e2e setup with recorded GitHub data (boba, S–M) — merged (#168, 2026-12-16); added by the user, 2026-12-16
**Why (user, 2026-12-16):** #163's manual checks are long and will come back with every UI change. A Playwright pilot turns the behaviour and text checks into specs, and the user keeps the visual ones (colours, layout at 375 and 1280 px). **Only the user runs it**, locally. Agents write the code and specs but never run Playwright, `npm run e2e`, `npm run e2e:record` or `npx playwright install`; the browser rule and the hook are unchanged. No CI job.
**What:**
- `@playwright/test` as a devDependency (approved by the user), Chromium only. `playwright.config.ts` starts the app (API and page) on its own port, keeps failure traces in a gitignored folder and saves no screenshots. Vitest skips `e2e/`.
- **Recordings by default (user, 2026-12-16):** one JSON file per fixture PR holding GitHub's responses as our server receives them (`pulls.get` and `pulls.listFiles`): response bodies only, never request headers or the token. They live in one gitignored folder in the main checkout, `.e2e-recordings/`, which each worktree finds through `git rev-parse --git-common-dir` (as `scripts/gh-app-token.mjs` finds `agents.yaml`). Add it to `.gitignore`.
- `npm run e2e:record`: the user runs it after a fixture changes or a recording is missing. It fetches the fixture PRs listed for the specs, with the token in `.env`.
- **Replay:** with `E2E_RECORDINGS=1`, which `npm run e2e` sets, the server's GitHub client reads the recordings instead of calling GitHub, so the server path is still tested. A missing recording fails with a clear message naming `npm run e2e:record`; it never falls back to GitHub quietly.
- **Never in production:** the flag must have no effect in `build/server.js` or on the deployed server (e.g. the replay code is left out of the production bundle, or the server refuses to start with the flag in production). Show how in the message to mochi.
- **Live runs:** `npm run e2e -- --live` (or similar) runs the same specs against real GitHub when an issue needs it.
- `npm run e2e` script; a one-line note in the PR on the user's one-time `npx playwright install chromium`.
**Acceptance:** `npm run check`, `npx tsc --noEmit`, the unit tests and the build pass; no spec is run by an agent. `Manual checks` for the user: install Chromium, record, run `npm run e2e` with one trivial spec (kimchi), run it with `--live`, and confirm that `build/server.js` ignores the flag.
**Tests (kimchi, on the PR branch after review):** unit tests for the replay reader (file lookup, missing recording, flag off means GitHub is called) and the production guard; the one trivial smoke spec under `e2e/`.
**Docs (mochi, on merge):** TESTING.md (e2e section, recordings), AGENTS.md (done with the brief).
**Built in #168 (boba, 2026-12-16):** the user ran the `@playwright/test` install in boba's session, because the browser hook blocks any command naming Playwright. The lockfile adds only `@playwright/test`, `playwright` and `playwright-core`.
- **Production guard:** `vite.server.config.mts` defines `process.env.E2E_RECORDINGS` as `undefined` for `build`. The check in `lib/github/client.ts` can then never be true, and the bundler drops the replay code: `build/server.js` contains no trace of it. `npm run dev`, which Playwright starts, keeps the flag.
- **Replay:** an Octokit `hook.wrap('request')` that answers `pulls.get` and `pulls.listFiles` from `{ pull, files }` (status and data). All listFiles pages are saved as one array. Recorded HTTP errors replay as Octokit errors, so a 404 fixture works. Any other call, or a missing recording, throws `e2e replay: No e2e recording for owner/repo#n … npm run e2e:record`, and GitHub is never called.
- **Files:** the PR list is `e2e/recorded-prs.json`. Recordings are named `owner__repo__n.json` (lowercase), and `E2E_RECORDINGS_DIR` overrides the folder (for unit tests). The recording code in `lib/github/e2e/recordings.ts` is shared with the record script.
- **Runner:** `scripts/e2e.mjs` handles `--live` by unsetting the flag. The app runs on port 3210 (`E2E_PORT`) on 127.0.0.1. Failure traces go to `.e2e-results/`, with trace screenshots off.
- **`.mts` (user, 2026-12-16):** `recordings.ts` became `recordings.mts` (51b2b93) to silence Node's MODULE_TYPELESS_PACKAGE_JSON warning from the record script. The user turned down a root `"type": "module"`, which would break `npm start` (the CommonJS `build/server.js`), and a nested `package.json`.

## S7-T31. e2e specs for #163 (kimchi, S) — merged with #163 (2026-12-16); added by the user, 2026-12-16
**Scope (user):** #163 only, behaviour and text only; the user keeps the visual checks. **#163 waits for these specs (user, 2026-12-16).**
**How:** after S7-T30 merges, kimchi merges `sprint-7` into #163's branch (no rebase, no force-push) and commits the specs under `e2e/` there, as with any tests on a PR branch. Fixtures #1, #2, #3 and #13 plus the landing samples:
- the "Files to look at" card: card order and row count; the "Not JS or TS" hover label;
- groups with counts, opening and closing by click, Enter and Space, and "also Security";
- no card on fixture #2 (JS/TS only);
- on #3, the exact sentence "3 files weren't scanned (2 no diff, 1 not JS or TS)";
- the landing sample finding counts.
**Selectors:** roles, accessible names and visible text first. If something can't be reached that way, kimchi asks for accessible names or a few `data-testid`s; takoyaki adds them on #163's branch while kimchi hands it over, then hands it back.
**Acceptance:** kimchi writes the specs but can't run them, so the user's first `npm run e2e` is their first real run; expect a round or two of fixes. banh-mi reviews the specs against this list. Then the user runs `npm run e2e`, does the visual checks (375 and 1280 px, colours) and merges #163.

## S7-T32. Not scanned line on the landing samples (takoyaki, XS) — merged (#171, 2026-12-17); added by the user, 2026-12-16
**Why (user, 2026-12-16):** the samples' migration and `package.json` aren't scanned, so the samples should say so, the same way a real analysis does.
**What:** the landing samples (`app/components/landing/samples.ts`) show the same "Not scanned" sentence and markers as a real result for their non-JS/TS files, with the reason counts. No new copy: reuse what #163 shows.
**Tests (kimchi, on the PR branch after review):** each sample's Not scanned sentence and counts, as component tests (not e2e).
**Acceptance:** standard checks; `Manual checks`: the samples at 375 and 1280 px.
**Built in #171 (takoyaki, 2026-12-16):** the Not scanned line is one shared component, `severity/NotScannedNote.tsx`, used by the samples and by real results, so the wording can't drift. Each sample has an `unscanned` list with made-up paths (two migrations and `package.json`). The samples have no file list, so this line is their only Not scanned marker.

## S7-T33. Turn off Next's AGENTS.md block; e2e in three browsers (boba, XS) — merged (#169, 2026-12-17); added by the user, 2026-12-16
- **`agentRules: false` in `next.config.ts` (user, 2026-12-16):** `next dev` (so `npm run dev` and `npm run e2e`) writes a "nextjs-agent-rules" block into AGENTS.md in every worktree and re-adds it when removed. Next's own log says `agentRules: false` turns it off (`next/dist/server/lib/start-server.js`). Until S7-T15 removes Next.js.
- **Firefox and WebKit projects in `playwright.config.ts`** beside Chromium, per the user's e2e principle ("high-impact, user-visible journeys across real browsers", 2026-12-16). The user installs them once with `npx playwright install firefox webkit`.
**Acceptance:** standard checks; no agent runs Playwright or `npm run dev`. `Manual checks`: run `npm run dev`, then `git status` shows AGENTS.md unchanged; `npm run e2e` runs every spec in all three browsers.

## S7-T34. Trim the e2e specs to user journeys (kimchi, S) — merged (#170, 2026-12-17); added by the user, 2026-12-16
**Why (user, 2026-12-16):** "Playwright should test high-impact, user-visible journeys across real browsers, not every edge case or business rule that belongs in faster unit or API tests." The #163 specs check counts, exact sentences and per-kind rows that unit and component tests can check faster.
**Keep as e2e (one spec each, roughly):**
1. Paste a fixture PR URL and analyze: results appear, "Files to look at" sits above Changed files, and a non-JS/TS file is marked Not scanned (fixture #1; replaces the smoke spec).
2. A PR with many such files: open and close a group with the mouse and with the keyboard (fixture #13).
3. A landing sample opens and shows its results.
**Move or drop:** row tags per kind, "no groups with 10 or fewer", "also Security", the migration row text, no card on #2, the exact Not scanned sentence and reason counts, the sample finding counts, group order and counts. Before deleting an e2e check, make sure a unit or component test covers it, and add one where none does.
**After S7-T33:** the kept specs must hold in Chromium, Firefox and WebKit, so avoid browser-specific selectors.
**Acceptance:** banh-mi checks that every dropped e2e check is covered elsewhere; the user runs `npm run e2e`. Prune `e2e/recorded-prs.json` to the fixtures still used.

## S7-T35. e2e recordings for the repository requests (boba, XS) — merged (#175, 2026-12-17); added by mochi, 2026-12-17
**Why:** S7-T8 adds `repos.get` and `repos.getLatestRelease`, and the recordings only cover `pulls.get` and `listFiles`. In replay, both new requests fail with "no recording", so repository info falls back to name and link, and each failure logs a console.error.
- Extend `PrRecording`, `lib/github/e2e/replay.ts` and `scripts/e2e-record.mjs` to record and replay both requests. A recorded 404 (no release) replays as a 404, which gives `latestRelease: null`.
- Agents don't run `npm run e2e:record` or `npm run e2e`. After the merge, the user re-records and runs the specs.
**Tests (kimchi):** replay returns the recorded repository and release, and a recorded 404 gives null.

## S7-T36. CDN in front of the site against floods (the user + boba, S) — done 2026-12-17 (#176, fix #179; rolled out and checked by the user); added by the user, 2026-12-17
The brief is in the private notes (`private/HOSTING-AND-SECURITY.md`, S7-T36). The PR stays general: a CDN in front of the site absorbs request floods, and the per-visitor limit keeps counting the real visitor. Rollout steps and manual checks are for the user.

## S7-T37. Results page fixes from the #178 checks (takoyaki, XS–S) — in review (#183); added by the user, 2026-12-18
**Decision in #183 (takoyaki, accepted by mochi 2026-12-18):** Changed files keeps `PathCell`, which cuts the end of the folder and keeps the file name. The start cut is a new `StartCutPath` (an rtl box with an ltr `<bdi>`), used in Affected areas above 640 px and in the Modules chips.
**Fixes after the user's manual checks (2026-12-18):** at 375 px, Blast radius "Largest file" gets its own full-width line, like Changed files, so the file name isn't split. In Affected areas the path gets its own full line at every width, with status and badge below; this replaces S7-T9's one-line row above 640 px.
**Depends on:** #178 (S7-T9) merged; it changes the same components. Found by the user in the #178 manual checks; causes from banh-mi.
- **"Analyze another PR" always on the right.** At 768 px the button wraps onto its own line and sits on the left. In `PRLine.tsx` nothing pushes it right once the row wraps (e.g. `ml-auto`, or `justify-between` on the wrapping row).
- **Paths cut from the start (decision, user 2026-12-18; `docs/DESIGN-DECISIONS.md`):** when a path doesn't fit, keep the file name and cut from the start: "…auth/session.ts", not "src/auth/session…". Covers the Affected areas rows above 640 px (`AffectedAreas.tsx`, today `min-[641px]:truncate`), Blast radius → Modules chips (`ModuleList.tsx`, today "src/a…" at 1024 px in the narrow third column) and any other path cut at the end. Changed files' `PathCell` already keeps the file name; reuse it if it fits.
**Tests (kimchi):** the button keeps its right-alignment class; each changed path renders with the start-cut pattern (classes and structure only; the look is a manual check).
**Acceptance:** "Manual checks" note: 768 px, the button on the right; 1024 px, Modules chips show the file or folder name; 1280 px, Affected areas → Auth reads "…auth/session.ts" and "…security/csrf.ts" (fixtures#14); 375 px unchanged (full paths, from #178).

## S7-T38. Results grid without gaps (takoyaki, S) — back in Sprint 7 (user, 2026-12-18; was S8-L1, then S7.1-T1); added by the user, 2026-12-18
**Depends on:** D22 merged (it changes D16's layout); S7-T37 merged (same components).
From 1024 px, build D22's packed layout in the results page (today `PRResults.tsx` is a 2-column CSS grid, so each row is as tall as its taller card, and `lg:row-span-2` on Files by severity leaves a hole beside the shorter side). Below 1024 px, the one-column order from S7-T9 stays. The skeleton (`PRResultsSkeleton.tsx`) matches, so nothing jumps. If S7-T15 (Vite) has merged by then, the file names may differ; build on the current frontend.
**Tests (kimchi):** below 1024 px the section order is unchanged; at every width the DOM keeps D16's order (D22 decided 2026-12-20: the grid-alt order, so the columns don't reorder the DOM; screen readers follow the DOM).
**Acceptance:** matches D22; "Manual checks" note at 1024 and 1280 px with fixtures#14 and a PR with no findings: no hole under Project info or beside Files by severity.

## S7-T39. R001 and R002 gaps found by the rule benchmark (boba, S) — merged (#185, 2026-12-22); added by the user, 2026-12-18
**Why:** E1's benchmark (`scripts/rule-eval/`, #181) and kimchi's fixtures#16 found gaps listed in `docs/KNOWN-LIMITATIONS.md`. This is the first rule change since the baseline, so it also gives E1 its "after" run.
**R001 (auth paths, `lib/diff/regex/paths.ts`):**
- A keyword inside parentheses, such as a Next.js route group: `app/(auth)/page.tsx`.
- New keywords: `sign-in`, `signin`, `sign-up`, `signup`.
- A keyword after a camelCase capital mid-name (user, 2026-12-18): `useAuth.ts`, `getSession.ts`. Expect new false alarms such as `useSessionStorage.ts`; the benchmark shows the cost.
**R002 (removed permission checks):**
- Checks written with optional chaining: `if (!user?.isAdmin)`.
- Removed login checks such as `if (!session?.user)` with a redirect.
**Labels (user, 2026-12-18):** an auth file is code that handles sign-in, sessions or permissions (hooks, services, middleware, auth route groups); UI that only calls it (`LogoutButton.tsx`) isn't. The E1 labels already follow this; don't relabel to fit the new output.
**Benchmark:** run `npm run rule-eval -- --out scripts/rule-eval/results/<date>-r001-r002.txt` on the branch and commit it. Report the before and after precision and recall per rule to mochi.
**Tests (kimchi):** each new match and each case that must stay unflagged (`author.ts`, `authority/`, a keyword mid-word in lowercase).
**Docs (mochi, on merge):** RULES.md for R002's wider scope; KNOWN-LIMITATIONS for what's fixed and any new false alarms.

## S7-T40. "Summary" sub-heading in Blast radius (takoyaki, XS) — polish; added by the user, 2026-12-18
**Merged (#208, 2026-12-23); decision (takoyaki):** the skeleton shows "Summary" and "Affected areas" as real text, as in D23's `loading.html` ("Affected areas" was a placeholder bar before).
**Why (user):** "for consistency we do need a sub header": Affected areas has one, the rows before it don't.
**Depends on:** D23 merged; S7-T37 (#183) merged, since it changes `BlastRadius.tsx`.
- An `h3` "Summary" above the Files, Modules and Largest file rows in `BlastRadiusDetails` (`app/components/BlastRadius.tsx`), styled like the "Affected areas" `h3`. "Summary" is the user's name; the top of the page has no visible "Summary" heading, so there's no clash.
- The skeleton (`BlastRadiusSkeleton.tsx`) gets a placeholder of the same height.
**Tests (kimchi):** the section has level-3 headings "Summary" then "Affected areas", in that order, under the "Blast radius" `h2`.
**Acceptance:** matches D23; "Manual checks" note at 375 and 1280 px: "Summary" lines up with "Affected areas" from 1024 px, and nothing jumps when results replace the skeleton.
