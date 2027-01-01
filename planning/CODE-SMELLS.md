# Code smell audit (S8-C20)

banh-mi, 2026-12-31, on `origin/release-0.8.0` @ 0c3467b. Read-only: `git grep` and small AST/grep scripts. No suite runs, no builds. Things the user already decided are left out (brief: `planning/SPRINT8.md` S8-C20). Ranked worst first; sizes XS/S/M. The user picks which groups (A–I) become tasks.

## Code

1. **"Test", "fixture" and "config" files are defined 4+ ways (M).**
   - `lib/diff/regex/paths.ts:138` `TEST_PATHS` and `:152` `TEST_FILE_PATTERNS`, `lib/diff/util/test-path.ts:3,8`, `lib/diff/regex/blast-radius.ts:23` `FIXTURE_PATTERN`, `lib/diff/regex/review-size.ts:7` `FIXTURE_OR_MOCK_FOLDER` and `:35` `CONFIG_FILE`, `paths.ts:104` `CONFIG_FILE_PATTERNS` and `:125` `ANY_CONFIG_FILE`, `lib/llm/paths.ts:32` `isTestCode`.
   - `TEST_PATHS` and `TEST_FILE_PATTERNS` are nearly the same list; the only real difference is fixtures. The names are swapped: `isTestPath` also matches `.test.` file names, and `isTestFile` also matches test folders. `isTestCode = isTestPath || isTestFile` is almost the same as `isTestPath` alone.
   - "Config file" means three different things. `.eslintrc.js` counts toward review size, but Ask Claude leaves it out. Code rules (`code.ts:144`) skip fixtures, but blast radius uses a different fixture regex.
   - Why: a change to what counts as a test lands in one place and not the others, and the copy can't describe one consistent behaviour (this came up in #299).
   - Fix: one `lib/diff/util/file-kind.ts` (`isTestOrFixture`, `isToolConfig`, `isMockOrLocale`) that each consumer combines. Which files each feature skips stays the user's call, after the behaviour differences are listed. This also takes `paths.ts` (9.2 KB, the largest source file) off the 10 KB edge.
2. **Dead modules and types (S).**
   - Whole files with no importers: `lib/github/analyze-pr.ts` (it also turns a changed-files failure into `[]`) and `lib/types/diff/diff-analyzer.ts`.
   - `lib/types/github/octokit.ts` is used only by `analyze-pr.ts`. Its `GenericResponse`, `PRAnalyzeData` and `PRMetadataResponse` are unused.
   - Unused types: `types/pr/metdata.ts:3` `ChangedFile` (a second `ChangedFile` with a different shape), `PatternCriteria` and `PatternDetail` (`lib/types/diff/pattern.ts`), `SecretScanKind`, `SendableFinding`, `BuiltRequest` and `RequestOptions` (`lib/llm/request.ts`).
   - Unused functions and constants: `buildPrMessage` (`lib/llm/prompt.ts`), and `PR_URL_QUERY_PARAM` (`server/lib/request.ts`, used only in its own file).
   - In `scripts/ai-eval`: `SENT_RULES`, `FailedCase`, `FrozenFinding`, `NoVerdict`, `r007/scan.ts` `scanFile`, `CODE_LIMIT` and `Half`, `UNRECORDED_PROMPT_VERSION`, `HUMAN_REVIEW_SCORE`.
   - About 30 exports are used only by tests. That's fine and not listed.
   - Fix: delete them; drop `export` where a name is only used in its own file.
3. **Rule IDs written as string literals in 9 places (S).**
   - Frontend: `app/components/_lib/auth-checks.ts:9` `'R02'`, `llm-rows.ts:14` `'R03'`, `size.ts:5` `'R04'`.
   - `lib/llm/outcomes.ts:10` `SECRETS_RULE`, and `lib/diff/util/format-data.ts` with `'R03'` 4 times.
   - `scripts/ai-eval/eligibility.ts:15,18`.
   - Why: retiring or renumbering a rule means a hand search (S8-C19 retires R04).
   - Fix: named IDs in `lib/shared/rule-ids.ts`, which the frontend may import.
4. **The R03 finding builders are copy-pasted (XS–S).** `lib/diff/util/format-data.ts:6–45` has four functions with three arg types, differing only in their message. Fix: one builder plus a message table keyed by `SecretScanType`. Since #294, only Ask Claude's hold-back reaches the three non-token builders.
5. **`findCodeFinding` duplicates `buildFindingObject` (XS).** `lib/diff/code.ts:23` rebuilds the same `Pattern` as `lib/diff/util/regex-finding.ts:9`; the only difference is that it doesn't trim the match. Fix: call `buildFindingObject`.
6. **Long positional parameter lists in the rule calls (S).** `findCodeFinding` (6), `findRegexFinding` (6), `buildFindingObject` (5). `getCodePatternFindings` (`code.ts:52`, 71 lines) is 8 calls like `(hunks, filename, PATTERNS, 'R07', (f, m) => …, OAUTH_REQUEST_PARAM)`. Fix: an options object `{ ruleId, patterns, message, onlyIf }`. Calls stay flat, with no matcher factory (user's decision).
7. **`lib/` holds browser and HTTP-server code (M).**
   - `lib/api.ts` is the browser fetch client: only `app/` uses it, and it imports `types/ui/api`.
   - `lib/response.ts`, `lib/rate-limit.ts` and `lib/visitor.ts` are used only by `server/`.
   - They're split in pairs: `server/lib/rate-limit.ts` ↔ `lib/rate-limit.ts`, `server/lib/github/budget.ts` ↔ `lib/github/budget.ts`.
   - Why: "lib" no longer means engine plus shared code, and the S8-C16 import rules guard the wrong boundary.
   - Fix: move `api.ts` under `app/`, and `response`, `rate-limit` and `visitor` under `server/lib`; update `biome.jsonc`.
8. **Misspelled file and duplicate types (XS–S).** `types/pr/metdata.ts` is misspelled and has 14 importers. Its `PRStatus` literal repeats `lib/shared/pr-status.ts` `PR_STATUS_MAP`, and its `ChangedFile` is dead (item 2). Fix: rename it to `metadata.ts` and derive `PRStatus` from the map. This doesn't merge the two types roots.
9. **`RiskIndicator.tsx:49` has three nested inline map callbacks (S).** The middle one is 55 lines, with an early return for R04 inside JSX. Fix: `SeverityGroup` and `RuleRow` components, best done with S8-C19's frontend.
10. **Long components and hooks (M).** `PRSummary.tsx:16` (112 lines), `useLlmPrompt` (100), `PRForm.tsx` (74), `SampleCarousel.tsx` (72), `AskDialog.tsx` (72), `PRAnalyzer.tsx` (66). Fix: split into named subcomponents or steps, one file per PR as it's touched.
11. **Magic numbers (XS).**
    - `1000` for milliseconds per second in `lib/github/budget.ts:27,45,58` and `lib/rate-limit.ts:36`.
    - "80 words" in `lib/llm/prompt.ts` and `prompt-general.ts`.
    - `app/components/_lib/size.ts:11` copy hard-codes "200 changed lines" (goes with S8-C19).
    - Fix: `MS_PER_SECOND` and `MAX_EXPLANATION_WORDS` constants.
12. **Unchecked casts (XS each).**
    - `lib/github/client.ts:133` casts `file.status as ChangedFile['status']`.
    - `scripts/ai-eval/count.mts:42,44` casts JSONL `as PrRecord[]` / `as PullRecord[]`.
    - `fetch.mts:80` and `r007/fetch-cli.mts:73` cast `closed as PullSummary[]`.
    - `part2/batches.ts:34` casts a `Map.get` result `as EvalCase`.
    - Fix: a type guard or schema parse, or a non-null check with an error.
13. **Old blank-after-return misses: 95 in 41 files.** Not a task; the user's file-by-file rule covers them (CODER.md).

## Tests (shorter pass)

- **T1. Negative assertions after a fixed 20 ms wait (S).** `CheckFiles.links.test.tsx:42,50` and `use-diff-anchors.test.ts:28,36,48` assert that nothing happened after `setTimeout(20)`. On a slow run they pass even if the effect fires later. Fix: await the promise or spy, or use fake timers, then assert.
- **T2. Two test files near 10 KB (XS–S).** `scripts/ai-eval/part2/__tests__/run.test.ts` (9.9 KB) and `lib/__tests__/schemas.pr-analysis.test.ts` (9.7 KB). Biome would skip them without a warning past 10 KB. Fix: split them by topic.
- **T3. Test fixtures cross layers (S).** Five `server/__tests__` files import `@/app/__tests__/fixtures`, which imports `lib/__tests__/fixtures`. Two different files are both named `fixtures.ts`. Fix: one shared API-response fixture module.
- **T4. One-letter import aliases (XS).** For example, `authFinding as f` in 6 test files, against the readable-fixtures rule. Fix: use the real names.

## Proposed fix tasks (one PR each)

| Group | Owner | When | Size | Covers |
|-------|-------|------|------|--------|
| A (S8-C21, #300) | boba | done | S | Dead code (2), R03 builder copies (4, 5) |
| B (S8-C22, #306 #308 #309) | boba + takoyaki | done | S | Rule IDs in `lib/shared` (3), magic numbers (11) |
| C (S8-C25, #310) | boba | done | M | One file-kind module (1); the user (2026-12-31): every feature skips fixture, config and test files |
| D (S8-C27, #312) | boba | done | S | Options objects for the rule calls (6) |
| E (S8-C28) | boba + takoyaki | done (#313) | M | Move browser and server code out of `lib/` (7, 8), with the `biome.jsonc` rules |
| F (S8-C29) | takoyaki | done (#321) | S–M | Split `RiskIndicator` (9, with S8-C19) and the long components (10) as they're touched |
| G (S8-C26, #311) | boba | done | XS | Unchecked casts (12) |
| H (S8-C23, #301) | kimchi | done | S | Test timing and size (T1, T2), aliases (T4) in the same files |
| I (S8-C30) | kimchi | done (#317) | S | Shared API-response fixtures (T3) |

None of this is a security finding or a behaviour bug. The exception is item 1, where review size and Ask Claude already disagree about "config"; that's behaviour, so it's under C for the user to decide.
