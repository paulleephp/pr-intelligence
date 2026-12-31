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
- **Then: S7-T15, the frontend without Next.js (Vite)** (user, 2026-12-06: "they need to be placed after high-priority tasks, so that the later tasks no longer rely on next.js"). How it works: `docs/ARCHITECTURE.md`.
- All of these come before the AI work. **S7-T14 (CSP; no longer on the AI hold, user 2026-12-09) and S7-T4 (AI section) start only after S7-T15 merges**, so they're written for the Vite build. S7-T1, S7-T2 and S7-T3 don't touch Next.js (server code, `lib/`) and may run alongside S7-T15 if someone is free.
- **Any time, alongside (boba, XS): S7-T10**, no CI run for a PR that only changes docs (user, 2026-12-06).
- **Paused for S7.1-T1 (user, 2026-12-19; S7.1-T1): S7-T11**, check a release before visitors get it, and keep old page chunks (user, 2026-12-06). The chunk carry-over must work for both `_next/static/` and Vite's `assets/`, or wait for S7-T15.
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

*Shipped or closed; brief trimmed (2026-12-26). Status: done (CI on every PR, #61). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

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

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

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
**Built for the Vite frontend (S7-T15):** no `next/*` imports. The page is prerendered (`docs/ARCHITECTURE.md`), so the section must render the same on the server and in the browser: the preview comes with the analysis, which only exists after a submit, so nothing AI-related is in the prerendered HTML. Clipboard, download (`Blob` + object URL) and the SDK are used only in event handlers. Everything the section loads comes from our own origin, except the call to `api.anthropic.com`, so it works under S7-T14's CSP; no inline `style` attributes in new components (Tailwind classes only).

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

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T7. "What is blast radius?" tooltip (takoyaki, S) — prioritized, after S7-T6; added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#209). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T8. Repository info for the PR (boba, S) — merged (#174, 2026-12-17); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T9. Results page in reading order (takoyaki, M) — merged (#178, 2026-12-18); added by the user, 2026-12-05

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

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

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T14. Content-Security-Policy (boba, S) — brief in `private/HOSTING-AND-SECURITY.md` (gitignored)

## S7-T15. Frontend without Next.js: Vite (boba, takoyaki, kimchi, mochi; M–L, 3–4 agent days) — after the prioritized tasks, before S7-T14 and S7-T4; added by the user, 2026-12-06

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#214, #219; v0.7.2). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T16. Due diligence: does AI assessment give meaningful insight? (boba + the user, M) — **closed: go (user, 2026-12-22)**, decided from the user's own check, without the study below; added by the user, 2026-12-06

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`. Results write-up (Part 1, Part 2 prompts), deleted 2026-12-29: `git show 2c26fad:planning/AI-DUE-DILIGENCE.md`.*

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

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T22. JS/TS-only findings and the "look at these files" list (boba, M) — **merged (#145, #146, 2026-12-11); docs done 2026-12-12**; added by the user, 2026-12-11

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T23. R007 name rules as data instead of 102 long regexes (boba, M) — merged (#167, 2026-12-17); added by the user, 2026-12-11

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T24. Show the "look at these files" list (takoyaki, S–M) — merged (#163, 2026-12-16, with the S7-T31 specs); added by the user, 2026-12-11

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T25. Severity rebalance: R013 medium, R001 and R014 low (boba, XS; kimchi tests) — **merged (#148 with tests #149, 2026-12-12)**; added by the user, 2026-12-12

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T26. Size: R008 review size for the PR, largest file in blast radius (galbi D20, boba, takoyaki; M) — merged (backend #164, 2026-12-15; UI #166, 2026-12-17); added by the user, 2026-12-12

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T27. "Get an AI review": our findings as context, and where to get one (galbi D21, boba, takoyaki; S) — **dropped (user, 2026-12-26)**: Greptile and Bugbot review only PRs on repos where their GitHub app is installed (admin rights), on any plan, so they can't review the public PRs our visitors paste; kept as a record; added by the user, 2026-12-12

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T28. Fixture PRs for manual checks (kimchi, S) — done (13 PRs, 2026-12-16); added by the user, 2026-12-15

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T29. GitHub App token helper for agents (boba, XS) — merged (#165, 2026-12-16); added by the user, 2026-12-16

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T30. Playwright e2e setup with recorded GitHub data (boba, S–M) — merged (#168, 2026-12-16); added by the user, 2026-12-16

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T31. e2e specs for #163 (kimchi, S) — merged with #163 (2026-12-16); added by the user, 2026-12-16

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T32. Not scanned line on the landing samples (takoyaki, XS) — merged (#171, 2026-12-17); added by the user, 2026-12-16

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T33. Turn off Next's AGENTS.md block; e2e in three browsers (boba, XS) — merged (#169, 2026-12-17); added by the user, 2026-12-16

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T34. Trim the e2e specs to user journeys (kimchi, S) — merged (#170, 2026-12-17); added by the user, 2026-12-16

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T35. e2e recordings for the repository requests (boba, XS) — merged (#175, 2026-12-17); added by mochi, 2026-12-17

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T36. CDN in front of the site against floods (the user + boba, S) — done 2026-12-17 (#176, fix #179; rolled out and checked by the user); added by the user, 2026-12-17

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T37. Results page fixes from the #178 checks (takoyaki, XS–S) — in review (#183); added by the user, 2026-12-18

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#183). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T38. Results grid without gaps (takoyaki, S) — back in Sprint 7 (user, 2026-12-18; was S8-L1, then S7.1-T1); added by the user, 2026-12-18

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#193). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T39. R001 and R002 gaps found by the rule benchmark (boba, S) — merged (#185, 2026-12-22); added by the user, 2026-12-18

*Shipped or closed; brief trimmed (2026-12-26). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

## S7-T40. "Summary" sub-heading in Blast radius (takoyaki, XS) — polish; added by the user, 2026-12-18

*Shipped or closed; brief trimmed (2026-12-26). Status: merged (#208). Full text: `git show 99262e5:planning/SPRINT7-TASKS.md`.*

