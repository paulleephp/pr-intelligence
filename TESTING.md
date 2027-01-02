# Testing Standards

**Vitest** handles unit and integration tests, for both backend and frontend. **React Testing Library** is used for components. **Playwright** runs end-to-end specs in `e2e/` (pilot for #163; S7-T30 and S7-T31, 2026-12-16). Agents write the specs and may run `pnpm run e2e` (user, 2026-12-22), watching it for hangs; otherwise agents never run a browser (AGENTS.md "No browsers, no heavy commands"). The user also does all visual checks, which the specs leave out.

Don't hard-code test counts or coverage figures in this file, because they go stale. Run `pnpm test --run` or `pnpm run test:coverage` for current numbers.

## Quick Start

```bash
pnpm test                       # All tests, watch mode
pnpm test --run              # All tests, run once (CI / before commit)
pnpm run test:frontend          # Frontend project only (components, hook, the api client)
pnpm run test:backend           # Backend project only (diff engine, GitHub client, API routes)
pnpm run test:backend --run  # Any script + `--run` = single run; add a path to narrow further
pnpm exec tsc --noEmit               # Type-check src AND tests (Vitest does not type-check)
pnpm run test:ui                # Browser UI
pnpm run test:coverage          # Coverage report (HTML in coverage/)
```

Use the project scripts while working on one side, so the frontend and backend coders don't break each other's loop. **Run the full `pnpm test --run` before committing:** the frontend fixtures use the real diff engine, so backend changes can break frontend tests.

> Watch mode only starts in an interactive terminal. In CI or agent shells (no TTY) every script runs once and exits.

> **Vitest strips types without checking them.** A green `pnpm test` does **not** mean the tests compile. Always run `pnpm exec tsc --noEmit` as well.

## Test File Organization

Tests live in `__tests__/` beside the code they cover.

```
lib/__tests__/
  ├── summarize-pr.test.ts       # summarizePr: file and line counts
  ├── parse-patch.test.ts        # parsePatch: added / removed / context lines
  ├── analyze-diff.test.ts       # analyzeDiff smoke tests, unscannedFiles
  ├── aggregate.test.ts          # aggregateData, category rule IDs, isBinaryFile
  ├── rules.<RULE_ID>.test.ts    # one file per rule: rules.R01 … rules.R17
  ├── rules.R03.<topic>.test.ts # R03 is split by topic: formats, generic-secret, keyword-names, skips and more
  ├── rules.js-ts-scope.test.ts  # code-pattern rules only run on JS/TS files (cross-rule)
  ├── strip-comment.test.ts      # comment removal before the R03 low-risk filter
  ├── github.client.test.ts      # lib/github/client.ts: Octokit client, PRMetadata / ChangedFile mapping (Octokit mocked)
  ├── github.errors.test.ts      # lib/github/errors.ts: toGitHubErrorResponse (pure, nothing mocked)
  ├── github.pr-metadata.test.ts # lib/github/pr-metadata/get.ts: getPRMetadata, getFullPRAnalysis (Octokit mocked)
  ├── github.pr-metadata.ask-claude.test.ts # getFullPRAnalysis's askClaude preview
  ├── ask-claude.security.test.ts # buildAskClaude: what never reaches the prompt (R03 files, test paths, secrets, long lines, headers)
  ├── ask-claude.outcomes.test.ts # buildAskClaude: each outcome, the 3-per-rule cap, private repos
  ├── ask-claude.size.test.ts    # buildAskClaude: the 50,000-byte limit (at, one over, multi-byte)
  ├── llm.<module>.test.ts       # lib/llm pieces: llm.decide (order of checks), llm.paths, llm.secret-scan, llm.outcomes, llm.patch-lines
  ├── llm.prompt.unchanged.test.ts # pins each Ask Claude prompt's text to its PROMPT_VERSIONS entry by hash: a text change fails here until the version goes up and the hash is measured again
  ├── shared.verbose-regex.test.ts # lib/shared/verbose-regex.ts
  ├── integration.test.ts        # URL parsing + constants working together
  ├── schemas.<endpoint>.test.ts # one file per endpoint's response schema: schemas.pr-metadata, schemas.pr-analysis, schemas.ask-claude
  ├── schemas.common.test.ts     # schemas every endpoint shares: { error } body, url query param
  ├── url.test.ts                # parsePRUrl
  ├── fixtures/
  │   ├── api-response.ts        # buildAnalysis() via the REAL engine; route-level mocks (PR metadata, errors, PR URLs) for server/__tests__ (S8-C30)
  │   ├── diff.ts                # changedFile (empty patch by default), malformed, prFiles (patch inputs) for summarize-pr / analyze-diff
  │   ├── ask-claude.ts          # buildAskClaude inputs: files, findings, PR text, BIG_FILE
  │   ├── github.ts              # Octokit response data, expected mapped PRMetadata, Octokit-shaped errors
  │   └── rules.ts               # rule-test builders (file, ruleIds, codeRuleIds, getSecretFindings, getSecretsOutsideComments…), FAKE token values (MOCK_SECRETS after S8-C13)
  └── mocks/
      └── octokit.ts             # vi.fn() mock of @octokit/rest (pulls.get, listFiles, paginate, serveFiles({ title, body, isPrivate }))

server/__tests__/
  ├── api-pr.test.ts             # GET /api/pr and GET /api/pr/analysis routes
  ├── api-rate-limit.test.ts     # limit per visitor, shared by both routes
  ├── rate-limit.test.ts         # server/lib/rate-limit.ts counting
  ├── response.test.ts           # server/lib/response.ts helpers
  ├── visitor.test.ts            # server/lib/visitor.ts
  ├── app.test.ts                # the Hono app: HEAD, 405s, JSON 404, 500
  ├── health.test.ts             # GET /health
  └── test-utils.ts              # createMockRequest() → standard Request

app/components/__tests__/
  ├── report-fixtures.ts         # buildReport() via the REAL engine (re-exports buildAnalysis); FILES per severity
  ├── severity.test.tsx          # SeverityBadge, SeverityBar, severity ordering helpers
  ├── change-summary.test.ts     # helpers that keep unchanged files out of the page's counts and lists
  ├── areas.test.ts              # buildAffectedAreas: rule → area mapping, file in several areas, order, empty
  ├── PRForm.test.tsx            # input, enable/disable, trim, Enter, loading, error alert
  ├── PRSummary.test.tsx         # header, stats, overall risk = highest severity
  ├── PRDashboard.test.tsx       # files by severity, line stats, empty PR (no NaN)
  ├── AffectedAreas.test.tsx     # hidden when no area findings; area cards, counts, file rows
  ├── RiskIndicator.test.tsx     # severity groups, rule rows, expandable findings
  ├── ChangedFilesTable.test.tsx # sort order, cells, fallbacks, empty state
  ├── PRResults.test.tsx         # loading/empty/loaded states, NO raw scores
  ├── use-pr-report.test.ts      # hook state machine, errors, abort/stale-response handling
  └── PRAnalyzer.test.tsx        # integration: type URL → click → report (only fetch stubbed)

test/setup.ts                    # jest-dom matchers + RTL cleanup (vitest setupFiles)
```

Rule tests go in `lib/__tests__/rules.<RULE_ID>.test.ts`, one file per rule. If a rule's file grows past Biome's 10 KB limit, split it by topic as `rules.<RULE_ID>.<topic>.test.ts` (as R03 is). Tests that cover several rules at once go in a named file such as `rules.js-ts-scope.test.ts`. Shared builders and test data live in `fixtures/rules.ts`: import them instead of redefining them.

Schema tests (`lib/schemas/`) follow the same idea: one `schemas.<endpoint>.test.ts` per endpoint's response schema, named after its file in `lib/schemas/`. A new endpoint gets its own file. Schemas that every endpoint uses go in `schemas.common.test.ts`. Test each rule with one changed field on a valid response, ideally real engine output (`buildAnalysis`), so a rejection can only come from that field. Each endpoint file also has one round-trip test: the route's real output (`getPRMetadata` / `getFullPRAnalysis` with only Octokit mocked) must parse to itself. `lib/api.ts` gives the UI the parsed data and Zod drops keys a schema doesn't define, so a field added to the response but not to the schema fails that test instead of silently never reaching the UI. Keep its input full, with no field left null and no array left empty, or a dropped field can hide there.

**Fake secrets in tests:** assemble token-shaped strings at runtime (`"sk_" + "live_" + "…"`, see `FAKE` in `fixtures/rules.ts`). A literal `sk_live_…`, `xoxb-…` or `AKIA…` in the source can trip GitHub push protection and block the push. AWS access keys are `AKIA`/`ASIA` + 16 characters (20 total); shorter strings are correctly *not* matched.

**R03 decisions (2026-11-22):**
- Secret scans are skipped in test paths (`TEST_PATHS`: `__tests__/`, `test(s)/`, `e2e/`, `fixture(s)/`, `*.test.*`, `*.spec.*`). Other rules still run there.
- A low-risk word (test, mock, TODO…) only suppresses a secret when it's in the code, not in a trailing comment.
- Quoted values are flagged in every file. Unquoted values are only flagged in config files (`CONFIG_FILE_PATTERNS`: `.env*`, `Dockerfile*`, YAML, `.ini`, `.toml`, `.conf`, `.cfg`, `.tfvars`) and shell files (`.sh`, `.bash`, `.zsh`, `.envrc`). In code files an unquoted value is a variable.
- What counts as a reference to another value depends on the file kind: code files only `${…}` (so `"$abc…"` is a literal); config files `$NAME` and `${…}`; shell files also `$(…)` and backticks. `process.env` lookups are never secrets.

**Scope: JavaScript/TypeScript only (2026-11-22).**
- Use `.ts`/`.tsx`/`.js` filenames for code-file test cases. Don't write tests for other languages, or for gaps in the existing non-JS checks (R005's Python/Go/Rust/Ruby/Gradle manifests). Where languages disagree, assert the JS/TS meaning.
- Shell scripts and `.envrc` stay in scope for secret scanning: they're config/deploy files of a JS/TS repo.
- Leave the existing non-JS tests alone. If one ever needs changing, don't update it: delete the test and ask the backend coder to delete the matching check.
- The code-pattern rules (R02, R06, R07, R09, R10) only run on JS/TS files (`JS_TS_FILE_PATTERN`). The gate is in `analyzeDiff`; the `code()` helper calls `getCodeReport` directly and skips it. Gate tests live in `rules.js-ts-scope.test.ts`.

### Documenting known bugs with `it.fails`

When a test shows a real bug that belongs to the coder to fix, write the assertion for the **correct** behavior and mark it `it.fails`, with a `KNOWN BUG` comment. The suite stays green. Once the bug is fixed, the test starts failing, which tells you to change `it.fails` back to `it`. Don't loosen the assertion to match the buggy output. Use `KNOWN GAP` instead for agreed behavior that isn't built yet.

**Check that each `it.fails` fails for the right reason.** Temporarily change it to `it`, run it, and read the assertion error (e.g. `expected [] to have a length of 1`). A test that fails because of a typo or a crash would otherwise sit in the suite looking like a documented bug.

**When a coder says a fix is in:** run the suite. The fixed `it.fails` tests now show as failures. Change them to `it`, and turn the `KNOWN BUG` comment into a short `Regression:` note.

**When asked to delete tests:** check whether they encode a decision the user made (look for a `Decision (date)` comment, README or this file). If they do, ask the user before deleting. A coder removing a feature isn't the same as the user dropping it. Tests for other languages are the exception: they're removed under the JS/TS-only rule.

## What Must Be Tested (from AGENTS.md acceptance criteria)

Tests for the deterministic engine are the core deliverable. Each rule needs:

1. **A positive case.** An input that triggers the rule, with assertions on `ruleId`, `severity`, and `filename`.
2. **A negative case.** Similar-looking input that must *not* trigger, such as a variable called `password_hint` or a word inside a string literal.
3. **Only added lines count.** The same content on a removed (`-`) or context line must not be flagged, unless the rule is meant to flag removals.
4. **Removed files.** Check the behavior when `status === "removed"`.

Review size isn't a rule since S8-C19: it's its own measure, in no severity or total. Its tests: `review-size.bands.test.ts` (bands), `schemas.review-size.test.ts`, `ask-claude.review-size.test.ts`, `review-size.test.ts` (which lines count) and `blast-radius.largest-file.test.ts` (S7-T26).

Aggregation:

- `overallSeverity` equals the **highest** severity found, and is `null` when there are no findings.
- `severityCounts`, `ruleCounts`, `fileSeverity`, and `fileSeverityCounts` add up correctly across several files.

Parser edge cases: binary files are skipped (`isBinaryFile`), an empty or missing `patch` doesn't crash, `\ No newline at end of file` is handled, and lines starting with `+++` or `---` inside hunks are classified correctly.

Regex timing: `lib/__tests__/regex.backtracking.test.ts` (#155) collects every `RegExp` exported from a module under `lib/diff` and times it on long inputs (`lib/__tests__/fixtures/regex-attacks.ts`), so a new exported regex is covered without a new test. The input depends on where the module is: `lib/diff/regex/secret/` and `lib/diff/constants/secret/` get the 300-character scan window, the modules listed in `PATH_MODULES` get long paths, and every other module gets 10,000-character lines. A new path module goes into `PATH_MODULES`. A piece that's only used inside a bigger regex and is slow on its own goes into `PIECES_ONLY`, with a comment saying where it's used.

**No per-rule timing tests for R09 (user, 2026-12-29, #289):** its one-pass lookup is simple enough; the regex backtracking test above still covers its exported regexes. Rules don't get their own timing tests unless the user asks (R03's long-line test stays).

Frontend: components show severity *groups* and must **never show raw scores**. `PRResults.test.tsx` enforces this. Keep it passing when you add new sections.

## General Rules

- **Mock external dependencies** (Octokit, network calls), but **not** the deterministic engine. Run that for real.
- **Assert behavior, not shape.** `expect(Array.isArray(analysis.secret)).toBe(true)` proves very little. Assert the actual findings.
- **Import Vitest APIs explicitly** (`import { describe, it, expect, vi } from "vitest"`). `globals: true` is on, but `tsconfig.json` doesn't include `vitest/globals` types.
- **Don't exclude tests from `tsconfig.json`.** They must pass `pnpm exec tsc --noEmit`. If a cast is unavoidable (deliberately invalid input, `vi.mock` limitations), put it in one helper with a comment saying why.
- **A string literal that contains `'` or `"` uses backticks where that reads better** (the user, 2026-12-30): `` `+const github_token = "abcd1234";` ``, not `'+const github_token = "abcd1234";'`. The rule is in CODER.md §11 and covers production code too.
- **Start helper names with a verb where one fits** (the user, 2026-12-29): `getChangedFile` and `overridePreview`, not `changed` and `withPreview`; locators as `get…`, `find…` or `click…`. Older files with noun-named helpers keep them until a separate rename.
- **Keep each test file under 10 KB.** Biome's `files.maxSize` silently skips larger files, so they aren't linted. Split by topic instead, as with `github.*.test.ts` and `rules.R03.*.test.ts`.

## Frontend Testing

Tools: `@testing-library/react`, `@testing-library/user-event` and `@testing-library/jest-dom`, on the `happy-dom` environment. `test/setup.ts` registers the jest-dom matchers and runs `cleanup()` after each test.

1. **Query the way a user would.** Prefer `getByRole` (with `name`), then `getByText` and `getByTitle`. Don't query by Tailwind class.
2. **Use `userEvent`, not `fireEvent`.** Call `const user = userEvent.setup()`, then `await user.type(...)` and `await user.click(...)`.
3. **Controlled components:** wrap them in a small harness with real `useState` (see `PRForm.test.tsx`), so typing behaves like the app.
4. **Build fixtures with the real engine.** Use `buildReport([...FILES])` or `buildAnalysis([...])`: `buildReport` is in `app/components/__tests__/report-fixtures.ts`, `buildAnalysis` in `lib/__tests__/fixtures/api-response.ts`. Don't hand-write `PRAnalysisResponse` objects: they drift from the backend.
5. **Mock at the right layer:**
   - Presentational components: no mocks, pass fixtures as props.
   - Hooks (`usePRReport`): `vi.mock` of the api client module and use `renderHook`.
   - Integration (`PRAnalyzer`) and `app/components/_lib/api.ts`: stub only the network with `vi.stubGlobal("fetch", mockFetch)`, and return real `Response` objects with a JSON `content-type`.
6. **Silence expected `console.error` calls** with `vi.spyOn(console, "error").mockImplementation(() => {})` in `beforeEach`, and restore them in `afterEach`.
7. **Async state:** use `findBy*` or `waitFor` for things that appear after a fetch. To observe in-flight state, return a hand-resolved `deferred()` promise (see `use-pr-report.test.ts`).

## Mock Data Organization

Keep test files readable: move large mock data out of them.

- **Static data** (API responses, expected results, error shapes) goes in a `fixtures/` file, e.g. `lib/__tests__/fixtures/github.ts`.
- **Mock functions** (`vi.fn()` stand-ins for a library) go in a `mocks/` file, e.g. `lib/__tests__/mocks/octokit.ts`.
- **Builders** that make inputs and run the engine go in a `fixtures/` file too, e.g. `file()` in `lib/__tests__/fixtures/rules.ts`, which returns a typed `ChangedFile` with defaults.
- Keep short inputs and the expected values a test is about inline, so a reader can see what's being checked.

## Testing API Routes

The routes in `server/routes/` are `GET` functions that take a standard `Request` and read the PR URL from the `?url=` query param: use `createMockRequest(path, prUrl)` from `server/__tests__/test-utils.ts`. Other methods and unknown paths are answered by `server/app.ts`, so test those with `app.request(path, { method: "POST" })`.

Mock the data layer (`@/lib/github/pr-metadata/get`), not Octokit, so the tests cover parsing, validation, and error-to-status mapping in the route. Each route should have tests for a valid URL (200); a missing, empty or invalid URL (400); 404, 429 and 500 errors from GitHub; and `POST` returning 405.

## Mocking

`vi.mock` is hoisted above imports, so mocks it uses must be declared with `vi.hoisted()`:

```typescript
const { mockGetPRMetadata } = vi.hoisted(() => ({ mockGetPRMetadata: vi.fn() }));
vi.mock("@/lib/github/pr-metadata/get", () => ({ getPRMetadata: mockGetPRMetadata }));
```

**Mocks kept in a separate file:** load the module inside `vi.hoisted`, so the `vi.mock` factory and the test share the same `vi.fn()` instances. Don't use a plain `import` plus a factory that imports the mock file again: after `vi.resetModules()` the factory can load a fresh copy.

```typescript
const { mockOctokit, mockPullsGet } = await vi.hoisted(() => import("./mocks/octokit"));
vi.mock("@octokit/rest", () => ({ Octokit: mockOctokit }));
```

**Mocking constructors (Vitest 4+):** if code under test calls `new X()` on a mock (e.g. `new Octokit()`), the mock implementation must be a `function` or `class`, **not an arrow function**. Otherwise you get `... is not a constructor`.

**Octokit specifics:** `lib/github/client.ts` creates its Octokit at module load, before any test runs. To assert on the constructor call: `mockOctokit.mockClear(); vi.resetModules(); await import("@/lib/github/client")`. `fetchChangedFiles` pages through `listFiles` with `paginate()`. `mocks/octokit.ts` mocks `paginate` to request pages until one comes back short, and `serveFiles(files)` makes `listFiles` serve a file list page by page. Clear `mockPaginate` with `mockClear()`, not `mockReset()`, or its implementation is dropped. Real Octokit follows GitHub's `Link` header instead, so don't assert the request count for a PR that is an exact multiple of the page size.

**Cleanup:** reset per-test mocks in `afterEach` with `mockReset()` (it also drops queued `mockResolvedValueOnce` values). `vi.restoreAllMocks()` only restores `vi.spyOn` spies; it doesn't reset `vi.fn()` mocks.

## Path Alias Pitfalls

`@/foo` means `./foo` from the repo root everywhere: `tsconfig.json`, Vite and `vitest.config.ts` agree (S8-C11, #290). So `@/types/…` is the root `types/` folder, and types under `lib/types/` are imported as `@/lib/types/…`; a wrong path now fails `tsc`.

**In tests, always use full paths**: `@/lib/types/...`, `@/lib/github/...`. The GitHub layer has no barrel file: import from `@/lib/github/client`, `@/lib/github/errors` or `@/lib/github/pr-metadata/get`.

## Coverage

Target: >80% statements, >75% branches, >80% functions/lines. The report covers every source file in `lib/`, `app/` and `server/`, including files no test imports (`coverage.include`). Test helpers in `__tests__/` and type files are left out.

## Pre-Commit

```bash
pnpm test --run && pnpm exec tsc --noEmit && pnpm run check && pnpm run build
```

- **`pnpm run check` runs Biome** (`biome check`: lint, formatting and import order; `biome.jsonc`: single quotes, semicolons only where needed; `design/` isn't formatted). It fails on any of them. `pnpm run lint` checks lint rules only and misses formatting, so use `check` before committing. Biome skips what `.gitignore` ignores, `public/`, `*.md` files, and any file over 10 KB.
- **Don't run `lint:fix` / `check:fix` without reading the diff:** one fix it offers turns the Octokit mock's `function` into an arrow function, which breaks `new Octokit()`. Intentional patterns carry a `biome-ignore` comment with the reason.

## The rule eval baseline

`scripts/rule-eval/cases/` holds hand-labelled PR diffs; `pnpm run rule-eval` prints how the rules score on them, with no network. `lib/__tests__/rule-eval.baseline.test.ts` runs them with the normal suite and compares their false alarms and misses with `scripts/rule-eval/baseline.json`, in both directions:
- **A new false alarm or miss fails** and names the case and the rule. Fix the rule, or, if the change is intended, update the baseline and say why in the PR.
- **A known one that no longer happens fails too,** so every improvement is recorded on purpose: run `pnpm run rule-eval --update-baseline` and commit `baseline.json`.
- `baseline.json` must be exactly what `--update-baseline` writes (one entry per line, sorted by case, then rule). Entries are compared by `caseId` and `ruleId`; `why` is a note for readers. Keep a `why` short: Biome wraps a line over 100 characters, and the wrapped file then fails `pnpm run check`.
- A new case file needs only its labels (`expected`); run `--update-baseline` if it adds a false alarm or miss you accept.
The old hand-saved reports in `results/` are history; new rule changes don't need one.

## Fixture PRs for manual checks

Open PRs with known contents live in the public repo [`paulleephp/pr-intelligence-fixtures`](https://github.com/paulleephp/pr-intelligence-fixtures#readme) (S7-T28, 2026-12-16). Its README lists every PR with the result the app should show, checked against our real `analyzeDiff`. Use them in "Manual checks" notes instead of hunting for public PRs.

- **Never merge a fixture PR**; it has to stay open to be analyzed. A new scenario is a new branch and PR, added to the README, pushed with the App token (AGENTS.md "Identity").
- **Fake data only:** no real secrets, names or hosts. Values in `.env` files must read as fake, so GitHub's secret scanning stays quiet.
- When a rule or the page changes what a fixture shows, kimchi updates its PR description and the README in the same task.

## End-to-end specs (Playwright)

A pilot covering #163 (S7-T30 and S7-T31, user, 2026-12-16). Specs run in Chromium, Firefox and WebKit (S7-T33, #169); install the browsers once with `pnpm exec playwright install`.
- **Agents (kimchi) write the specs and may run them with `pnpm run e2e`** (user, 2026-12-22). After a minute, check the output; if it hasn't moved, stop the run and its dev server (port 3210) and report the hang. `--live`, `e2e:record` and `pnpm exec playwright install` stay with the user. No CI job.
- **User journeys only (user, 2026-12-16):** "Playwright should test high-impact, user-visible journeys across real browsers, not every edge case or business rule that belongs in faster unit or API tests." A spec walks one journey, such as analysing a PR and finding the Files to look at card, or opening a group with the keyboard. Counts, exact sentences, per-kind rows and other edge cases go in unit or component tests. Colours, layout and phone widths stay manual checks, and no screenshots are saved.
- **Recorded GitHub data by default:** GitHub's responses for each fixture PR are saved in the gitignored `.e2e-recordings/` in the main checkout, and the server replays them when `E2E_RECORDINGS=1` (set by `pnpm run e2e`). The user refreshes them with `pnpm run e2e:record` after a fixture changes. `pnpm run e2e --live` checks against real GitHub when an issue needs it. Replay never works in the production build.
- Selectors: roles, accessible names and visible text first, `data-testid` only when nothing else works.

## Tips

- **Probe before writing tests.** To see what the engine does with many inputs, write a throwaway `lib/__tests__/zz-probe.test.ts` that runs `analyzeDiff` on each case and prints the findings, then delete it.
- **Count tests with the JSON reporter, not `vitest list`.** `vitest list` doesn't expand `it.each` rows. Use `pnpm exec vitest run --reporter=json --outputFile=<file>` and read `numTotalTests` and each `assertionResults[].title`.
- **When moving or splitting test files,** save the JSON report before and after and compare the (full name, status) pairs. Every old test should still exist with the same result.

## Config

`vitest.config.ts` has two **projects** (`--project <name>`):

| Project | Environment | Includes |
|---|---|---|
| `frontend` | `happy-dom` + `test/setup.ts` | `app/components/**/*.test.{ts,tsx}`, `src/**/*.test.tsx` (the Vite entry and prerender, S7-T15); the api client's tests (`api.test.ts`, `api.ask-claude.test.ts`) are in `app/components/__tests__/` since S8-C28 |
| `backend` | `node` (no DOM) | `lib/**/*.test.ts`, `app/**/*.test.ts`, `scripts/ai-eval/**/*.test.ts` (the AI eval's offline helpers, in `__tests__/` beside the code; S7-T16), minus the frontend files |

The tab-icon test checks `public/icon.svg` (moved from `app/icon.svg` in S7-T15).

**Entry scripts and modules:** an entry `.mts` must not share a name with a `.ts` module in the same folder (e.g. `report.mts` and `report.ts`): Vite resolves `.mts` first, so a test importing `report` would run the entry script. Name entry scripts `*-cli.mts` (S7-T16, #217).

**When adding a test file**, put it somewhere a project already includes. If it belongs to the frontend but lives outside `app/components/` and `src/`, add it to `FRONTEND_TESTS` in `vitest.config.ts`. Otherwise it silently runs in the wrong environment.

## Known Issues (as of 2026-11-23)

| Issue | Impact | Fix |
|---|---|---|
| Rule coverage incomplete | R01, R06 and R08 have only a few cases (in `aggregate.test.ts` / `rules.js-ts-scope.test.ts`) | Add a `rules.<RULE_ID>.test.ts` file for each |
| Few browser E2E tests | A few Playwright specs (#163's card, D23), run by agents or the user. Elsewhere component and integration tests run in happy-dom, so they can't catch real layout, CSS or `next/image` behavior | Widen e2e if the pilot works out |
| `.vue` / `.svelte` not scanned for HTML injection (KNOWN GAP; fix in S7-T18) | Decided 2026-11-23: the other code-pattern rules stay off for these files, but they should be scanned for the innerHTML part of R10. 4 `it.fails` in `rules.R10.test.ts`: 2 DOM sinks in `<script>` and 2 framework raw-HTML directives (`v-html`, `{@html}`). Vue's and Svelte's auto-escaping doesn't make the gap redundant: these opt-outs and direct DOM writes bypass it, as `dangerouslySetInnerHTML` does in React | Run R10's HTML-injection patterns on these files; add patterns for the two directives |
| Dockerfile edge cases (untested, low priority) | `Dockerfile.md` and `Dockerfile.json` count as Dockerfiles. The old `ENV KEY value` form and `*.Dockerfile` names aren't detected | Not decided |
