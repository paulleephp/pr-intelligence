# Sprint 7: Task Briefs (AI assessment, bring your own key)

Spec: `SPRINT7.md`. Read the whole spec before starting any of these tasks, especially "Which findings are sent" and "What is sent". **The security exclusions are the most important part of this feature; when in doubt, don't send.**

**Prerequisite from Sprint 4:** S4-T4 (line numbers and stable IDs on findings) merged.

No database this sprint: the verdict cache is deferred (SPRINT7.md "Future deliverables").

**Order**
- **Before everything else: D13, then S7-T6** (after submit: scroll to the results, hide the input, analyze another PR; user, 2026-12-05, "higher priority than the rest"). Independent of the AI work.
- **Next: the results page in reading order (user, 2026-12-05, "second prioritized task"):** D16 (galbi, layout, includes the D15 tooltip) and S7-T8 (boba, repository info) in parallel, then S7-T9 (takoyaki, the new layout), then S7-T7 (the Blast radius tooltip, on the heading where S7-T9 puts it).
- All of these come before the AI work.
- **Any time, alongside (boba, XS): S7-T10**, no CI run for a PR that only changes docs (user, 2026-12-06).
- **Any time, alongside (boba, M): S7-T11**, check a release before visitors get it, and keep old page chunks (user, 2026-12-06). Not before the Sprint 6 release is live.
- **takoyaki, XS, as soon as #129 (D17) merges: S7-T13**, one font weight each for Condensed and Mono (user, 2026-12-06). Fits before S7-T6, which waits for D13.
- **Any time, alongside (boba, XS–S): S7-T12**, `zod/mini` instead of `zod` to cut about 35 KB from the page (user, 2026-12-06).
- First: S7-T0 (CI workflow, carried from Sprint 4), so every later Sprint 7 PR is checked by CI.
- Wave A, in parallel: S7-T1 (payload builder), S7-T2 (Claude client)
- Wave B: S7-T3 (route, needs S7-T1 and S7-T2)
- Wave C: S7-T4 (frontend; can start on S7-T1's preview data, then wire up S7-T3)
- Tester (S7-T5) follows each wave. Reviewer after each PR.

## S7-T0. CI workflow (backend, S; first, carried over from Sprint 4)
**Moved to Sprint 5 as P17 (user, 2026-12-02),** together with the deploy to our own server (P18). The brief below still applies; if P17 has merged, Sprint 7 starts at Wave A.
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

## S7-T1. Eligibility and payload builder (backend, M)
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
  5. Cut the flagged line with 5 lines of context either side from its patch hunk. Keep the patch's `+`/`-`/space markers and include removed lines inside the window (R002 is about removals). Never reach outside the hunk.
     - **R002 from a removed line has no `line`** (Sprint 4 decision: no position in the new file). The payload builder must still locate it, e.g. by recording the removed line's position in the old file or in the hunk (an `oldLine` field set by `parsePatch`). Add that here as part of S7-T1; don't send R002 without context.
  6. Run the secret detectors over each snippet. **Any match → drop the finding** with status `possible-secret`. Never redact-and-send.
  7. Serialize to JSON; if over **10 KB** (10,000 bytes, measured as UTF-8 bytes, e.g. `Buffer.byteLength(json, "utf8")`), status `too-large` and nothing is sent.
- **Per-finding outcome** for the UI: `sent`, `excluded-security`, `deterministic`, `excluded-file`, `possible-secret`. (`not-js-ts` was dropped by the user on 2026-12-02: it can't occur, see step 3.)
- **Preview in the analysis response:** add `aiAssessment: { available, reason?, findings: [{ id, outcome, reason }], payloadBytes, limitBytes: 10000 }`. It must not contain the snippets themselves. `available` is false for private repos, no eligible findings, or too-large.
- **Private flag:** read `base.repo.private` from the `pulls.get` response the analysis route already makes. No extra request.

**Out of scope:** calling Claude; the JSON download (future deliverable).

**Acceptance (fixtures)**
- An R015 finding in `src/nav.ts` → sent, snippet is lines n−5 to n+5.
- An R016 finding in a file that also has an R007 finding → `excluded-file`, nothing from that file in the payload.
- An R002 finding whose snippet contains an `AKIA…` key → `possible-secret`, not in the payload.
- A hand-built R016 finding on a non-JS/TS file (the rules never produce one) → `excluded-file`, nothing from that file in the payload.
- 20 eligible findings → `too-large` when the JSON is over 10,000 bytes; payload empty.
- Private repo → `available: false`, reason `private-repo`, payload empty.
- The preview never includes snippet text.

## S7-T2. Claude client (backend, M)
**Role:** Coder (backend)
**Files:** new `lib/llm/claude.ts`, `lib/llm/prompt.ts`, `lib/schemas/ai-assessment.ts`; add `@anthropic-ai/sdk`

**Scope**
- One function, no provider interface (Claude is the only platform): `assess({ payload, apiKey }): Promise<AssessResult>`. `AssessResult` is either `{ ok: true, verdicts, usage: { inputTokens, outputTokens }, model }` or `{ ok: false, error: "invalid-key" | "rate-limited" | "usage-limit" | "refused" | "invalid-output" | "provider-error" }`.
- **Implementation** (SPRINT7.md "Backend deliverables" 1):
  - Official SDK, client created per request with the user's key. Never read a key from the environment.
  - Model `claude-opus-5-5`; set `output_config.effort` explicitly (`"high"`); don't send `thinking: { type: "disabled" }` or `budget_tokens` (both rejected by this model).
  - Structured output with the verdict schema (`output_config.format`), then validate with Zod anyway.
  - Check `stop_reason` before reading the result. Enable the server-side refusal fallback (`fallbacks: "default"` with its beta flag). A final `refusal` → `error: "refused"`.
  - Invalid output → retry once with the validation error in the prompt, then `invalid-output`.
  - Map SDK errors with the SDK's typed error classes (authentication → `invalid-key`, rate limit → `rate-limited`), not by matching message text.
  - **`usage-limit`** (user, 2026-12-02; SPRINT7.md's "token limit"): Anthropic capped or restricted the request for the key's account, for whatever reason: spend or usage limit reached, credit balance too low, or the key not permitted to use the model. It has nothing to do with our own 10 KB cap. Map it from the SDK's typed errors for permission and billing; check the SDK and API error documentation for which types and codes these are. If a case can only be told apart by message text, map it to `provider-error` instead and list it in the PR.
  - **Confirm every SDK call against the SDK's documentation** (structured outputs and fallbacks together on the beta messages endpoint in particular). Don't write SDK calls from memory.
- **Prompt** (`lib/llm/prompt.ts`), versioned with a `PROMPT_VERSION` constant (returned with results; would be part of a future cache key):
  - The AI sees only diff snippets from one PR, never the whole repository, and must answer "unclear" when the snippet doesn't show enough.
  - Per finding: verdict (`confirmed` / `likely-harmless` / `worse-than-rule` / `unclear`) and an explanation of about 80 words max that references line numbers.
  - It must not assign or change severity.
- **Never log** the API key, the request body or the payload. Error logs record only the error kind and status code.

**Acceptance:** with the SDK mocked, each error kind maps correctly, the retry happens exactly once, the key never appears in any log call, and a valid response yields typed verdicts with token usage.

## S7-T3. Assessment route (backend, M)
**Role:** Coder (backend)
**Depends on:** S7-T1, S7-T2
**Files:** new `server/routes/assessment.ts`, mapped in `server/app.ts`; `lib/schemas/request.ts`; `lib/api.ts` and `lib/api-constants.ts` (allowlist, timeout); AGENTS.md Key Decision 10 and README "Design Decisions" (API)

**Scope**
- `POST /api/pr/assessment` with body `{ url, apiKey }`, validated with Zod:
  1. Re-fetch the PR and rebuild the payload **on the server** with S7-T1. Never accept findings or snippets from the client; the security exclusions are only meaningful if the server applies them.
  2. Private repo, nothing eligible, or over 10 KB → 400 with the reason, no call to Claude.
  3. Call Claude and return verdicts, token usage, model, prompt version and `assessedAt`. Nothing is saved.
- Error mapping: `invalid-key` → 401, `rate-limited` → 429, `usage-limit` → 403, `refused` → 422 with "Claude declined to assess this", `invalid-output` / `provider-error` → 502.
- Set the route's `maxDuration` high enough for an AI call (check `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/maxDuration.md`). The app runs on our own server since P18, not Vercel, so there's no platform function limit; make sure Caddy's proxy timeout allows the call too.
- `lib/api.ts`: add the endpoint to the allowlist with its own longer timeout (the 20s default is too short for AI calls) and Zod validation of the response.
- **The key never appears in the URL, in logs or in the response.** It's read from the POST body, used once, and dropped.
- **Caddy (P18 hardening):** Caddy rejects every method except GET and HEAD with 405, so add a named exception for `POST /api/pr/assessment` only in `deploy/Caddyfile`. The 16 KB body limit is fine: the body is just `{ url, apiKey }` (well under 1 KB), because the server rebuilds the payload itself; the 10 KB cap is on what goes to Claude, not on what comes in. A Caddyfile change reaches the server only when the user reruns `deploy/setup.sh` (a deploy doesn't update Caddy), so say so in the PR.
- **Already done in S6-T17 (#109):** the Caddy exception above and the HSTS header below. Caddy has no time limit on answers by default, so an AI call isn't cut off. The route runs on Hono, so `maxDuration` doesn't apply.
- **HSTS (banh-mi, #68 review):** in the same Caddyfile change, add `header Strict-Transport-Security "max-age=31536000"` to `prrev.you`, before users send API keys.

**Acceptance:** with Claude mocked, the server ignores any findings in the request body; a private repo is rejected before any Claude call; each error maps to its status; no log call contains the key.

## S7-T4. AI assessment section (frontend, M)
**Also:** the landing page's "How it works" step 2 says "No AI involved" (S6-T10). Propose new wording to the user and change it with this task.

**Role:** Coder (frontend)
**Depends on:** S7-T1 (preview data); S7-T3 (sending)
**Design:** build from the merged prototype `design/ai-assessment.html`, `design/ai-states.html` and `design/ai-results.html` (D2, #48), including its approved copy (verdict labels, not-sent lines, form, errors, results footer). The "Assess again" key form in `ai-results.html` lacks the lock icon on its "Bring your own key…" line; use the ready page's key form (with the icon) in both places.
**Files:** new `app/components/ai-assessment/` (section, key form, finding lists, verdict badge); place the section below the deterministic results; verdict display next to findings in the existing finding views

**Scope** (SPRINT7.md "Frontend" 1–4, using its exact wording)
- **Always visible.** Shows why AI is offered and which findings in this PR will be sent, each with its reason.
- **Two not-sent lists:** "For security reasons…" (with the JS/TS-only statement) and "Not sent, on purpose". Also show `possible-secret` and `excluded-file` outcomes with plain explanations.
- **States:**
  - private repo: "AI assessment isn't available for private repositories"
  - no eligible findings, no button: "AI wouldn't add anything for this PR: all findings are deterministic" when every finding is deterministic; "Nothing in this PR can be sent to AI" (with its body text, SPRINT7.md Frontend 1) when at least one is held back for security. Decide from the per-finding outcomes.
  - too large: "Too large for AI assessment (over 10 KB)"
- **Form:**
  - password-type key input with the "Bring your own key…" text; the key is held only in component state and is never written to `localStorage`, cookies or the URL; clear it after the request
  - the size against the cap
- **During:** loading state; the request can take tens of seconds. **After:** tokens used, the model, and errors explained per status (invalid key, rate limited, declined, failed).
- **Results:** each verdict next to its finding; the rule's severity unchanged. Text and icons, STYLEGUIDE.md colors, never color alone.
- Results live in component state only; reloading the page clears them (no cache this sprint).

**Acceptance:** renders every state above against fixture data; the key isn't present in storage, the URL or the DOM after submit; works at mobile width.

## S7-T5. Tests
**Role:** Tester
**Scope**
- S7-T1: one test per filtering step and per outcome; the 10 KB boundary (exactly 10,000 bytes and one over; include a multi-byte case, e.g. accented characters, where the character count is under 10,000 but the byte count is over); the preview never contains snippet text. **Security tests are the priority:** for each excluded rule (R003, R004, R006, R007, R009, R011), prove nothing from that file reaches the payload, even when an eligible rule fires on the same file.
- S7-T2: error mapping (including `usage-limit`), the single retry, no key in logs (spy on `console`), refusal handling.
- S7-T3: server ignores client-sent findings; private repo rejected before any Claude call; status mapping.
- S7-T4: every UI state; the key isn't in storage or the URL after submit.

## S7-T6. After submit: scroll to the results, hide the input, analyze another PR (takoyaki, S) — first in Sprint 7; added by the user, 2026-12-05
**Why (user, 2026-12-05):** "Also, on mobile, after clicking analyzing PR, the page should scroll to below; it currently looks like nothing happened. We can also Hide the input after entering the PR URL and give user option to analyze another PR after the analysis is complete. This can be put on next sprint, but with higher priority than the rest"
**Depends on:** D13 merged (galbi designs it first). Built from the merged prototype.

**Behavior** (the look is D13's):
1. **Scroll on submit:** when an analysis starts, the page scrolls so the compact line that names the PR (D13, `id="analysis"`) sits just below the sticky header (`scroll-margin-top: 80px`), with the loading skeleton under it, if it isn't already in view. On a phone that is always the case today; on wide screens it usually isn't needed. Smooth scrolling, but instant with `prefers-reduced-motion`. Don't move focus; the existing status line already announces "Analyzing…".
2. **Input hidden after submit:** once a valid URL is submitted, the form is replaced by a compact line that names the PR being analyzed (D13 decides what it shows). It stays hidden while loading and after the results arrive.
3. **"Analyze another PR":** shown when the analysis is complete (results or the no-findings result). It brings the input back, empty and focused. The current results stay until the next analysis starts, then the steps above repeat.
4. **Errors keep the input:** if the request fails (400, 404, 429, the 300-file limit, timeout, network), the input comes back with the URL still in it and the error under it, as today, so it can be corrected. The 3-second wait after an analysis (S6-T8) still applies.
5. The landing sections (machines, How it works) still hide while there is a result, as today.

**Out of scope:** the URL in the page address and the browser's back button (not asked for).
**Acceptance:** matches D13; all five points; no browser checks by agents, "Manual checks" note in the PR (375 and 1280 px; submit, loading, result, Analyze another PR, an error case; reduced motion on and off).
**Tests (kimchi, after merge):** input hidden after submit and while loading; "Analyze another PR" shown only when complete, brings back an empty, focused input; results kept until the next submit; input and URL kept on each error; scroll called on submit (mocked `scrollIntoView`) with `behavior` depending on reduced motion.

## S7-T7. "What is blast radius?" tooltip (takoyaki, S) — prioritized, after S7-T6; added by the user, 2026-12-05
**Why (user, 2026-12-05):** "Another prioritized task for next sprint. Add tooltip with question mark icon next to Blast radius header. It should explain what blast radius is when clicked or hovered over it"
**Depends on:** D15 merged (galbi designs it first).
- A question-mark icon button right after the "Blast radius" heading. After S7-T9 that heading is in the Blast radius section (blast radius details and Affected areas); if the summary keeps a "Blast radius" label next to the level, it gets the same button (and a placeholder of the same size in the skeleton, so nothing moves). Icon in its own SVG file, like the other icons.
- **Opens on hover, on keyboard focus and on click or tap.** Click or tap toggles it, which is what makes it work on phones. It closes on Escape, on a click or tap outside, and when the pointer or focus leaves (unless it was opened by a click).
- **Accessible:** a real `<button>` with an accessible name ("What is blast radius?"), `aria-expanded`, and the text tied to it with `aria-describedby` or as a disclosure. At least 24 × 24 px touch target. Doesn't cover the heading, stays on screen at 375 px.
- **Text** (draft by mochi from Key Decision 17; the user may edit it in review): "How far this PR's changes reach. It counts the changed files (lockfiles, snapshots, images and files with no real change are left out) and the top-level modules they touch. The level is the higher of the two: Low is up to 10 files in 1 module, Medium 11–30 files or 2–3 modules, High 31 or more files or 4 or more modules. It's worked out from the list of changed files only, so it doesn't follow imports into code the PR didn't change. The test line is shown separately and doesn't change the level." Keep the level numbers in one place: build them from the same constants the blast-radius levels use, so the text can't go out of date.
- No new dependency for the popup.
**Acceptance:** matches D15; works with mouse, keyboard and touch; "Manual checks" note (375 and 1280 px; hover, Tab + Escape, tap and tap outside).
**Tests (kimchi, after merge):** the button's name and `aria-expanded`; opens on click, focus and hover, closes on Escape and outside click; the text's level numbers match the blast-radius constants.

## S7-T8. Repository info for the PR (boba, S) — prioritized, with D16; added by the user, 2026-12-05
**Why (user, 2026-12-05):** the results need to say which project the PR belongs to: "project name, url, stars, forks, description, website and list of tags with latest release link".
- `GET /api/pr` adds a `repository` object: `fullName` (`owner/repo`), `url`, `stars`, `forks`, `description` (nullable), `website` (GitHub's `homepage`, nullable), `topics` (array), and `latestRelease` (`{ name, tag, url, publishedAt }` or null).
- **Two more GitHub requests** per PR: `repos.get` and `repos.getLatestRelease`. No release (404) gives `latestRelease: null` and isn't an error. If either request fails for another reason, the PR still loads and `repository` has what's known (at least `fullName` and `url`, which come from the PR itself). Requests run in parallel with `pulls.get`. Our per-visitor limit is unchanged.
- **"Tags" are the repository's topics** (mochi's reading: the labels under the description on GitHub; they come with `repos.get`, so no extra request). If the user meant version tags, that's one more request, decided in review.
- **Website** is shown as a link only if it is an `http:` or `https:` URL; otherwise null (it's free text set by the repo owner). Zod schema in `lib/schemas/`, type under `lib/types/`, both updated.
- Not a conflict-prone file this time, but `lib/schemas/pr-metadata.ts` and the metadata type change: S7-T9 starts after this is merged.
**Tests (kimchi, after merge):** all fields mapped; no release gives null; a failed `repos.get` still returns the PR; a website that isn't http(s) gives null; the schema rejects a malformed `repository`.

## S7-T9. Results page in reading order (takoyaki, M) — prioritized, after D16 and S7-T8; added by the user, 2026-12-05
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


## S7-T11. Check a release before it goes live (boba, M) — any time in Sprint 7; added by the user, 2026-12-06
**Why:** today `deploy/release.sh` switches `current` to the new release, restarts the app and only then checks `/health`. A bad release serves visitors until the automatic rollback, and pages that are already open lose their old `/_next/static` chunks. The user asked for steps from blue-green deployment, but **keeping the restart** instead of switching traffic in Caddy (user, 2026-12-06: "restart is fine"). So the few seconds of API downtime per deploy stay, and the Caddyfile doesn't change.
**Depends on:** the Sprint 6 release being live.
**Files:** `deploy/release.sh`, `deploy/setup.sh`, new systemd units in `deploy/`, `docs/DEPLOY.md` (via mochi).

**Steps in `release.sh`**
1. **Unpack** into `releases/<sha>`, as today.
2. **Keep old chunks:** copy the previous release's `site/_next/static` files into the new release without overwriting any, so a tab still showing the old page can load its chunks. It must not grow without limit across deploys (for example, carry over only from the previous release and drop carried files older than 7 days).
3. **Trial run before the switch:** start the new release on a spare port (3001) while the live app keeps serving on 3000, and wait until its `/health` reports the new sha (the same 30-second limit). Then stop it. If it fails, delete the new release and exit 1; `current` and the live app are never touched.
   - Start and stop it the way the restart works today: the `deploy` user writes to a file and a systemd path unit reacts (e.g. `pr-intelligence-check.path` / `.service`), so the `deploy` user needs no sudo. The trial service reads `/etc/pr-intelligence.env` like the main one, binds to `127.0.0.1` only, and has its own cache folder, because the main unit's `ExecStartPre` empties `/var/cache/pr-intelligence`.
   - The server has 1 GB of RAM. Give the trial process a smaller heap than the main one (e.g. `--max-old-space-size=256`), and make sure it's stopped on every path out of the script, including errors.
4. **Switch and restart** as today: `current` → new release, restart, health check on 3000, automatic rollback if it fails.
5. **Rollback** stays as today: `rollback.yml` and the automatic rollback use a release that's still on the server (the last 3 are kept), with a restart.

**Server setup:** the new units need a `setup.sh` run by the user once, after the PR merges into `main`. Write the exact commands in the PR under "Manual checks".
**Out of scope:** switching traffic in Caddy, running two live slots, zero-downtime restarts.
**Acceptance:** a release whose server doesn't start, or reports the wrong sha, is rejected without a restart of the live app and without changing `current`; a good release deploys as before; open pages from the previous release still load their chunks; no trial process is left running after any outcome. Agents can't test this on the server: the PR's "Manual checks" give the user the steps, including one deliberately broken release (for example through `workflow_dispatch` on a branch, if the user agrees).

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
- `font-bold` → `font-semibold` on the hero h1 (`page.tsx`) and the Header wordmark; remove `font-medium` in `HowItWorks.tsx`. Nothing else may ask for Condensed 700 or Mono 500 afterwards (grep the display and mono classes).
- Use `cn()` in each component whose classes change (CODER.md §14).
**Acceptance:** the build's `_next/static/media` has no Condensed 700 or Mono 500 files and preloads 3 font files instead of 5; matches the merged D17 prototype; "Manual checks" note for the user (375 and 1280 px: hero, wordmark, "How it works", a card title, mono file paths; no fake-bold look).
**Tests (kimchi, after merge):** update any test that checks those classes; a test that `layout.tsx` asks for only Condensed 600 and Mono 400, if that can be checked without a build.
