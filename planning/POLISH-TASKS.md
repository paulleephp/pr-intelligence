# Polish: Task Briefs

Sprint 5 (polish) and the polish work that outlived it. Finished items were trimmed on 2026-12-08 (user): their decisions live in `docs/DESIGN-DECISIONS.md` and `docs/KNOWN-LIMITATIONS.md`, and the full briefs are in git history (this file before 2026-12-08). PR titles: `[<id>] P<n>: <summary>`; PRs target the current sprint branch.

## Done

| # | Item | PR |
|---|------|----|
| P1 | R007 flags identifiers that only contain "password" | #34 |
| P2 | Narrow the `ssh` keyword in R007 | #41 |
| P3 | App subtitle no longer claims AI or test suggestions | #38 |
| P4 | Retake the README and site screenshots | #43 |
| P5 | Scan only the first 300 characters of each line for secrets | #45 |
| P6 | Named R007 rules check the value | #55, tests #57 |
| P7 | Comment and number the secret regexes (RX-067 to RX-118) | #75 |
| P8 | Drop the Go `name type =` form from R007 | #42 |
| P9 | Match camelCase secret names in R007 | #62, tests #67 |
| P10 | Remaining `ssh_key` false alarms | #70, tests #73 |
| P11 | YAML template placeholders | dropped (user, 2026-12-03) |
| P12 | R007 skips comments | #71, tests #74 |
| P13 | Mobile changed-files row and faint text contrast | #52, #54, #56 |
| P14 | Comment and number every other non-trivial regex (RX-001 to RX-066) | #58 |
| P16 | App icons as separate SVG files | #59, tests #60 |
| P17 | CI workflow | #61 |
| P18 | Deploy on merge to `main` (runbook in `private/`) | #68, tests #72 |
| P19 | Remove R006 (CI/CD) and R011 (infrastructure) | #64, tests #66 |
| P20 | Next.js 16.5.0 and React 19.3.1 | #69 (Dependabot deferred, below) |
| — | GitHub Pages site | #36, #37, #39; removed in Sprint 6 (`prrev.you` is live) |

## P15. Regex deep dive and readability refactor (user, with boba) — in progress since 2026-12-08
**Decision (user, 2026-12-02):** the user reviews every numbered regex and refactors them to be human-readable.
**How (user, 2026-12-08):** #134 set the standard, `verboseRegex` (`lib/diff/regex/verbose.ts`; CODER.md §13). The remaining regexes are converted a few at a time in small refactor PRs the user assigns to boba, reviewed by hand by the user alongside other work. Conversions keep behaviour; a behaviour change found along the way goes through the normal flow (mochi briefs, boba builds, kimchi tests).
**Numbers (user, 2026-12-08):** converted regexes keep their `RX-nnn` number. The user removes each number while reviewing that regex by hand, to mark it reviewed. **The inventory file was deleted (user, 2026-12-12: "Most of our cleanup is done")**; the numbers left in the code are the record. Still numbered after #167: RX-063 (`lib/diff/util/is-binary.ts`) and RX-118 (`lib/diff/util/strip-comment.ts`), the last P15 PR (boba). New regexes get no number (user, 2026-12-15, CODER.md §13); the highest ever used is RX-125.
**Comment cleanup (boba, later; user, 2026-12-12):** bring the regexes merged in #142 and #143 in line with CODER.md §13's newer layout rules (outer comment doesn't repeat inline ones; `|` on its own line; groups open on their own line). Comments and layout only, same built regexes.

**Progress**
- **#134 (merged):** RX-001 to RX-005 converted. It also changed behaviour: RX-001 became case-insensitive with an unescaped `github.com` dot (put back in #136); RX-003 now accepts a backtick quote (it uses the shared `quote`; it was `["']?`); `FIXTURE_PATTERN` (RX-028) now also matches a `fixture/` folder.
- **#136 (merged):** restores `PR_URL_REGEX` to its exact pre-#134 source and flags; converts the whole R015 chain, RX-006 to RX-018, into `lib/diff/regex/navigation.ts` (single-use pieces inlined; only `NOT_A_PROPERTY`, `LOCATION_OBJECT` and `UNSAFE_VALUE` stay named); adds a guard so a `${}` piece with flags, whitespace or a leading `#` throws. The user reviewed RX-001 to RX-018, so #136 removes their numbers. CODER.md §13 updated after merge.
- **#139 (merged):** RX-019 to RX-023 (R016) converted into `lib/diff/regex/dangerous-code.ts`, numbers kept. User-approved (2026-12-09): the two plain-name patterns (`dangerouslySetInnerHTML`, `child_process`) move to the end of the list; the same lines are flagged, only the quoted match in the message can differ on a line that matches two patterns. The user reviewed RX-019 to RX-023 (2026-12-09), so #139 also removes their numbers.
- **#142 (merged):** The user reviewed RX-024 to RX-037 (2026-12-09), so #142 also removes their numbers (b2a86ec). RX-024 to RX-037. RX-024 stays a plain regex (user: too simple for `verboseRegex`); RX-025 converted in `code.ts`; the dependency regexes move to `lib/diff/regex/dependency.ts` and the blast-radius ones to `lib/diff/regex/blast-radius.ts`, leaving only plain lists in the constants files. Numbers kept. `PIP_OPERATOR` stays named (user, 2026-12-09), since it appears twice in one regex. From the user's review: `["']` became `QUOTE` in the new `lib/diff/regex/common.ts` (da47c3a), kept there and under that name (user, 2026-12-09).
- **#143 (merged):** The user reviewed RX-038 to RX-061, RX-119 and RX-120 (2026-12-09), so #143 also removes their numbers (e3abe8d). RX-038 to RX-061. `JS_TS_FILE_PATTERN` moves to `lib/diff/regex/file.ts`, `RUNNABLE_FOLDER_PATTERN` to `lib/diff/regex/mode-change.ts`, and every regex in `constants/paths.ts` to `lib/diff/regex/paths.ts` (`constants/paths.ts` deleted). New shared pieces RX-119 (`OPTIONAL_SUFFIX`) and RX-120 (`CONFIG_EXTENSION`). Numbers kept.  RX-041 is retired: its regex (`/[a-z]/g`, which built `[aA]` classes) is gone with `anyCase()` (b129668, the user's inline `(?i: … )`). **Tester follow-up (kimchi):** test headers in R001, R003, R004, R010, R014 and R018 still name `constants/paths.ts` or `constants/mode-change.ts`.
- **#144 (merged):** RX-062 to RX-093. Patch headers (RX-064, RX-065) move to `lib/diff/regex/patch.ts`; the secret-scan regexes to `lib/diff/regex/secret/` (camel-case, file-kinds, line-filters, literals), deleting three regex-only files in `constants/secret/` (`constants/secret/line-filters.ts` keeps `SECRET_SCAN_LINE_LIMIT`). `common.ts` gains `QUOTE_OR_BACKTICK`, and `OPTIONAL_SUFFIX` moves there from `paths.ts` (the `.env` file kind uses it too). Left as they are: RX-062 and RX-081 (under 10 characters), RX-063 (a plain sentence), RX-067 to RX-070 (word lists). `literalAfter()` keeps a `.source` string while `rule-builders.ts` (RX-094 on) still joins strings. Numbers kept.  **Tester follow-up (kimchi):** test headers that name `constants/secret/camel-case`, `file-kinds`, `literals` or `line-filters`.
- **RX-066 (user, 2026-12-09):** reviewed by hand and kept as a plain regex (`ChangedFilesTable.tsx`, the path split); takoyaki drops `RX-066:` from the code comment in their next PR that touches the file or in S7-T13.

**Tests**
- **Now (kimchi, after #136):** `PR_URL_REGEX` refuses `HTTPS://GITHUB.COM/…` and `https://githubXcom/…`; fix the stale RX-001 to RX-005 file names in test headers.
- **`verbose.ts` tests on hold (user, 2026-12-08)** until it's close to final. Cases kept for then: throws on `${/abc/i}` (flags), `${/x y/}` (space), `a ${/#x/} b` (leading `#`) and a string piece with a tab; passes `/[?\#]/`, `/\#x/`, and `/a\.b/` followed by a `#` comment.
- Not yet briefed: RX-003 accepting a backtick quote; the "(no test)" non-match cases of RX-003 to RX-005.

**Notes for the remaining regexes**
- `paths.ts` and `constants/secret/file-kinds.ts` both export a `CONFIG_FILE_PATTERNS`, with different contents.
- RX-087's `env\(` only works when a letter or digit follows, because of the `\b` after the group; `env("X")` gets past it but isn't flagged anyway. RX-087 has no effect in code, where a value must start with a quote.
- RX-118's comment says "one space or tab", but `/\s/` is any whitespace. Fix the wording if the refactor touches it (user, 2026-12-03).
- Regexes under 10 characters need no comment or number (CODER.md §13); use the same line when deciding what the refactor leaves alone.
- Three overlapping test-path checks with slightly different rules: `TEST_PATHS` (RX-057/058, lowercased path, counts `fixture`/`fixtures` folders), `TEST_FILE_PATTERNS` (RX-059/060, `i` flag) and `FIXTURE_PATTERN` (RX-028).
- RX-052 accepts `dockerfile.md` (its optional suffix accepts `.md`).
- RX-025 builds a new `RegExp` for every added line and pattern; it could be compiled once per pattern.
- `[\w]+` in RX-058 is just `\w+`.

## P20 (rest). Dependabot — deferred (user, via boba, 2026-12-03)
**Why (user, 2026-12-03):** the worst Next.js CVEs hit the App Router core, so the main defence is patching fast; with deploy-on-merge, a patched build is live minutes after the user merges. (After S7-T15 the frontend is on Vite; re-scope the grouped packages then.)
**Scope when picked up:** `.github/dependabot.yml` for npm: weekly version updates grouped into one PR for the framework packages; other packages security updates only. Limit open PRs to a few; label them. The user picks the target branch and turns on Dependabot alerts and security updates in the repo settings (agents can't).
**Notes:** without `target-branch`, an `allow` list also limits security updates; with `target-branch: staging` the config covers version updates only and security PRs still go to `main`; the config takes effect only once it's on `main`.
**Acceptance:** GitHub shows no Dependabot config error on the PR; CI passes.
