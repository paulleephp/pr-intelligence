# Regex Inventory

Every non-trivial regex in the app, numbered `RX-nnn` and commented in the code (`// RX-nnn: …`). Built for the user's regex deep dive and readability refactor (`POLISH-TASKS.md` P15). Source: P14 (#58), RX-001 to RX-066.

- **Secret scan not included yet:** `lib/diff/constants/secret.ts`, `patterns.ts` and `lib/diff/util/strip-comment.ts` are numbered by P7, from RX-067, after P9–P12.
- **Retired numbers:** RX-045, RX-046, RX-047, RX-054, RX-055 and RX-056 went with R006/R011 (P19, #64). Numbers aren't reused.
- **New regexes:** the PR that adds one numbers and comments it (CODER.md "Regex Comments") and lists it for mochi to add here.
- **Find a regex in code:** search for its number, e.g. `RX-017`. File names are listed rather than line numbers, which drift.

## Inventory

| # | File | What it matches |
|---|------|-----------------|
| RX-001 | `lib/constants.ts` | a GitHub pull request URL; captures owner, repo and PR number; allows a query string |
| RX-002 | `lib/diff/change-detection.ts` | NODE_ENV set to prod or production with `=`, `:` or a space; not a `==` comparison |
| RX-003 | `lib/diff/change-detection.ts` | a `production:` or `prod:` key at the start of a line (YAML, JSON), not `::` |
| RX-004 | `lib/diff/change-detection.ts` | an upper-case PROD_ or PRODUCTION_ name assigned with `=` (not `==`) or `:` |
| RX-005 | `lib/diff/change-detection.ts` | a `--prod` or `--production` command-line flag |
| RX-006 | `lib/diff/change-detection.ts` | piece: an optional `window.`, `self.` or `globalThis.` before the location owner |
| RX-007 | `lib/diff/change-detection.ts` | piece: the global object that owns `location` |
| RX-008 | `lib/diff/change-detection.ts` | piece: RX-006 + RX-007 + `.location` |
| RX-009 | `lib/diff/change-detection.ts` | piece: lookbehind; the match can't start after a word character, `.` or `$` |
| RX-010 | `lib/diff/change-detection.ts` | piece: the opening quote, captured so RX-013 can require the same one |
| RX-011 | `lib/diff/change-detection.ts` | piece: how a safe URL starts: `/` (but not `//`), `./`, `../`, `?`, `#` or `http(s)://` |
| RX-012 | `lib/diff/change-detection.ts` | piece: the rest of the string: no quote, backslash or newline, and no `${` |
| RX-013 | `lib/diff/change-detection.ts` | piece: backreference to the quote RX-010 captured |
| RX-014 | `lib/diff/change-detection.ts` | piece: after the closing quote, only `;`, `)`, `,`, a `//` comment or end of line |
| RX-015 | `lib/diff/change-detection.ts` | piece: a whole safe value: RX-010 + RX-011 + RX-012 + RX-013 + RX-014 |
| RX-016 | `lib/diff/change-detection.ts` | piece: lookahead; what follows (after spaces) isn't a safe value (RX-015) |
| RX-017 | `lib/diff/change-detection.ts` | R015: assignment to a global location or its `.href` with an unsafe value |
| RX-018 | `lib/diff/change-detection.ts` | R015: a `location.assign(` or `location.replace(` call whose argument isn't safe |
| RX-019 | `lib/diff/change-detection.ts` | an `eval(` call |
| RX-020 | `lib/diff/change-detection.ts` | the `new Function(` constructor (capital F) |
| RX-021 | `lib/diff/change-detection.ts` | a write to `.innerHTML` or `.outerHTML` with `=` or `+=`, not a `===` comparison |
| RX-022 | `lib/diff/change-detection.ts` | a `document.write(` or `document.writeln(` call |
| RX-023 | `lib/diff/change-detection.ts` | an exec/execSync/execFile/execFileSync/spawn/spawnSync call that isn't a method call |
| RX-024 | `lib/diff/code.ts` | a pattern that is a single word (letters, digits, `_`), so it's matched as a whole word |
| RX-025 | `lib/diff/code.ts` | built: the word from RX-024 as a whole word, so `des` isn't found in `description` |
| RX-026 | `lib/diff/constants/blast-radius.ts` | second pattern: a `__snapshots__` folder at the start of the path or after a `/` |
| RX-027 | `lib/diff/constants/blast-radius.ts` | first pattern: a `.md` or `.mdx` file (any case) |
| RX-028 | `lib/diff/constants/blast-radius.ts` | a `fixtures` folder at the start of the path or after a `/` (any case) |
| RX-029 | `lib/diff/constants/dependency.ts` | piece: optional range prefix, then a version of at least `major.minor` |
| RX-030 | `lib/diff/constants/dependency.ts` | piece: a pip version operator |
| RX-031 | `lib/diff/constants/dependency.ts` | built: a package.json dependency line; captures the name |
| RX-032 | `lib/diff/constants/dependency.ts` | built: a requirements.txt line; captures the name |
| RX-033 | `lib/diff/constants/dependency.ts` | a go.mod requirement, `[require] <module path> vX.Y.Z`; captures the module path |
| RX-034 | `lib/diff/constants/dependency.ts` | built: a Cargo.toml dependency line; captures the name |
| RX-035 | `lib/diff/constants/dependency.ts` | a Gemfile `gem 'name'` line; captures the name |
| RX-036 | `lib/diff/constants/dependency.ts` | a Gradle dependency line; captures `group:artifact` |
| RX-037 | `lib/diff/constants/dependency.ts` | a requirements file name: `requirements`, optional suffix, `.txt` or `.in` |
| RX-038 | `lib/diff/constants/file.ts` | a JS/TS file extension: js, mjs, cjs, ts, mts, cts, jsx or tsx (any case) |
| RX-039 | `lib/diff/constants/mode-change.ts` | a `bin`, `scripts`, `.husky` or `.githooks` folder anywhere in the path |
| RX-040 | `lib/diff/constants/paths.ts` | piece: lookahead; where a path keyword ends (separator, digit, end, camelCase) |
| RX-041 | `lib/diff/constants/paths.ts` | each lowercase letter, which becomes `[aA]` so the keyword matches in any case |
| RX-042 | `lib/diff/constants/paths.ts` | built: `/`, then one of the names in any case (RX-041), then RX-040 |
| RX-043 | `lib/diff/constants/paths.ts` | built: a folder whose whole name is one of the names (the path is lowercased first) |
| RX-044 | `lib/diff/constants/paths.ts` | R001: an auth keyword starting a path segment (RX-042) |
| RX-045 | retired | ~~a `.gitlab-ci.yml` or `.gitlab-ci.yaml` file~~ Removed with R006/R011 (P19, #64) |
| RX-046 | retired | ~~a Dockerfile, optionally with a suffix such as `.prod`~~ Removed with R006/R011 (P19, #64) |
| RX-047 | retired | ~~a docker-compose file, optionally with a suffix, ending in `.yml` or `.yaml`~~ Removed with R006/R011 (P19, #64) |
| RX-048 | `lib/diff/constants/paths.ts` | a `.env` file name, optionally with a suffix such as `.production` |
| RX-049 | `lib/diff/constants/paths.ts` | a `tsconfig.json` file name, optionally with a suffix such as `.build` |
| RX-050 | `lib/diff/constants/paths.ts` | a `webpack.config` file name with a JS/TS extension |
| RX-051 | `lib/diff/constants/paths.ts` | a `next.config` file name with a JS/TS extension |
| RX-052 | `lib/diff/constants/paths.ts` | a Dockerfile name, optionally with a suffix such as `.dev` |
| RX-053 | `lib/diff/constants/paths.ts` | R014: a security keyword starting a path segment (RX-042) |
| RX-054 | retired | ~~a terraform, k8s, kubernetes or helm folder (RX-043)~~ Removed with R006/R011 (P19, #64) |
| RX-055 | retired | ~~a Terraform file: `.tf`, `.tfvars` or `.tf.json`~~ Removed with R006/R011 (P19, #64) |
| RX-056 | retired | ~~a Helm chart file under `charts/<name>/`~~ Removed with R006/R011 (P19, #64) |
| RX-057 | `lib/diff/constants/paths.ts` | a __tests__, test, tests, e2e, fixture or fixtures folder (RX-043) |
| RX-058 | `lib/diff/constants/paths.ts` | a `.test.` or `.spec.` file name with an extension |
| RX-059 | `lib/diff/constants/paths.ts` | a `.test.` or `.spec.` file name (any case) |
| RX-060 | `lib/diff/constants/paths.ts` | a __tests__, test, tests or e2e folder at the start of the path or after a `/` |
| RX-061 | `lib/diff/constants/paths.ts` | R003/R004: a migration or migrations folder (RX-043) |
| RX-062 | `lib/diff/dependency.ts` | a comma and any spaces at the end of a line |
| RX-063 | `lib/diff/util/is-binary.ts` | git's "Binary files … differ" line, on any line of the patch (`m` flag) |
| RX-064 | `lib/diff/util/parse-patch.ts` | a hunk header; captures the start line in the new file |
| RX-065 | `lib/diff/util/parse-patch.ts` | a `--- a/…`, `+++ b/…` or `/dev/null` file header line |
| RX-066 | `app/components/ChangedFilesTable.tsx` | the position right after each `/`, so the split keeps the `/` on the part before it |

## Left uncommented as trivial

Plain words, literal paths or extensions:

`/\.snap$/i`, `/^docs\//i` (blast-radius.ts); `/^\.npmrc$/`, `/\/\.github\/workflows\//`, `/\/\.circleci\//`, `/\/jenkinsfile$/` (paths.ts); `/\bdangerouslySetInnerHTML\b/`, `/\bchild_process\b/` (change-detection.ts)

## Notes for the deep dive

Collected in `POLISH-TASKS.md` P15.
