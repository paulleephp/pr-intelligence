# Regex Inventory

Every non-trivial regex in the app, numbered `RX-nnn` and commented in the code (`// RX-nnn: …`). Built for the user's regex deep dive and readability refactor (`POLISH-TASKS.md` P15). Source: P14 (#58), RX-001 to RX-066, and P7 (#75), RX-067 to RX-118 (the secret scan, split into `lib/diff/constants/secret/`).

- **Keyword lists** (RX-067 to RX-070) get one number each: they're plain words that only become regexes in RX-100. RX-118 (`/\s/`) is numbered only because P7's brief named its file.
- **Short regexes aren't numbered (user, 2026-12-03):** a regex under 10 characters needs no comment and no number (CODER.md §13). Existing numbers stay.
- **Retired numbers:** RX-045, RX-046, RX-047, RX-054, RX-055 and RX-056 went with R006/R011 (P19, #64). Numbers aren't reused.
- **Numbers mark regexes not yet reviewed (user, 2026-12-08):** a regex keeps its number when it's converted to `verboseRegex` (marked "(verboseRegex)" in the File column). The user removes the number, in the code, while reviewing the regex by hand; mochi then takes its row out of this list. Numbers aren't reused.
- **New regexes:** the PR that adds one numbers and comments it (CODER.md §13) and lists it for mochi to add here.
- **Find a regex in code:** search for its number, e.g. `RX-017`. File names are listed rather than line numbers, which drift.

## Inventory

| # | File | What it matches |
|---|------|-----------------|
| RX-001 | `lib/url.ts` (verboseRegex) | a GitHub pull request URL, or a link to any page under it; captures owner, repo and PR number |
| RX-002 | `lib/diff/regex/prod-config.ts` (verboseRegex) | NODE_ENV set to prod or production with `=`, `:` or a space; not a `==` comparison |
| RX-003 | `lib/diff/regex/prod-config.ts` (verboseRegex) | a `production:` or `prod:` key at the start of a line (YAML, JSON), not `::` |
| RX-004 | `lib/diff/regex/prod-config.ts` (verboseRegex) | an upper-case PROD_ or PRODUCTION_ name assigned with `=` (not `==`) or `:` |
| RX-005 | `lib/diff/regex/prod-config.ts` (verboseRegex) | a `--prod` or `--production` command-line flag |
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
| RX-067 | `lib/diff/constants/patterns.ts` | piece: names that hold an API key or token |
| RX-068 | `lib/diff/constants/patterns.ts` | piece: names that hold a password or a secret key |
| RX-069 | `lib/diff/constants/patterns.ts` | piece: names that hold a private key |
| RX-070 | `lib/diff/constants/patterns.ts` | piece: names that hold an SSH key or its passphrase, plus RX-069 |
| RX-071 | `lib/diff/constants/secret/camel-case.ts` | a lower-case letter or digit right before a capital |
| RX-072 | `lib/diff/constants/secret/camel-case.ts` | piece: a quoted string followed by `:` or `=` (not `==`), with an optional `]` in between |
| RX-073 | `lib/diff/constants/secret/camel-case.ts` | piece: any other quoted text, up to the same quote or the end of the line |
| RX-074 | `lib/diff/constants/secret/camel-case.ts` | piece: `=` or `:` and the unquoted value after it, up to the next space |
| RX-075 | `lib/diff/constants/secret/camel-case.ts` | built: the parts of a line of code: RX-072, RX-073 or RX-071 |
| RX-076 | `lib/diff/constants/secret/camel-case.ts` | built: the parts of a config or shell line: RX-072, RX-073, RX-074 or RX-071 |
| RX-077 | `lib/diff/constants/secret/file-kinds.ts` | a `.env` file, optionally with a suffix |
| RX-078 | `lib/diff/constants/secret/file-kinds.ts` | a Dockerfile, optionally with a suffix that isn't a source-code extension |
| RX-079 | `lib/diff/constants/secret/file-kinds.ts` | a config file extension |
| RX-080 | `lib/diff/constants/secret/file-kinds.ts` | a shell script extension |
| RX-081 | `lib/diff/constants/secret/file-kinds.ts` | a YAML file |
| RX-082 | `lib/diff/constants/secret/line-filters.ts` | a JS/TS line that starts with a block comment: `/*`, `{/*` in JSX, or the `*` of a JSDoc line |
| RX-083 | `lib/diff/constants/secret/line-filters.ts` | a placeholder word with no letter on either side |
| RX-084 | `lib/diff/constants/secret/literals.ts` | piece: lookahead for code: the value isn't a template that starts with `${` |
| RX-085 | `lib/diff/constants/secret/literals.ts` | piece: lookahead for config files: the value isn't `$VAR` or `${VAR}`, quoted or not |
| RX-086 | `lib/diff/constants/secret/literals.ts` | piece: lookahead for shell scripts: the value isn't `$VAR`, `${VAR}`, `$(command)` or a command in backticks |
| RX-087 | `lib/diff/constants/secret/literals.ts` | piece: lookahead: the value doesn't start with a word that can't be a secret: a boolean, a type, `process.env`, `await`, `new` and so on |
| RX-088 | `lib/diff/constants/secret/literals.ts` | piece: quoted text of 4 or more characters |
| RX-089 | `lib/diff/constants/secret/literals.ts` | piece: RX-088 without backticks, which run a command in a shell script |
| RX-090 | `lib/diff/constants/secret/literals.ts` | piece: names joined by dots, so a setting that is read, not a secret |
| RX-091 | `lib/diff/constants/secret/literals.ts` | piece: an unquoted value of 4 or more characters that isn't RX-090 |
| RX-092 | `lib/diff/constants/secret/literals.ts` | piece: lookahead: no single `|` after the value, which would make it a union of TypeScript literal types |
| RX-093 | `lib/diff/constants/secret/literals.ts` | piece: a hard-coded value for one file kind: its reference lookahead (RX-084, RX-085 or RX-086), RX-087, its value (RX-088, RX-089 or RX-091) and, in code, RX-092 |
| RX-094 | `lib/diff/constants/secret/rule-builders.ts` | piece: an optional TypeScript type after the name |
| RX-095 | `lib/diff/constants/secret/rule-builders.ts` | piece: what joins a name to its value: the closing quote and `]` of a key if there are any, then `=`, `??=`, `||=`, `&&=` (each may follow RX-094), `:` or `:=` |
| RX-096 | `lib/diff/constants/secret/rule-builders.ts` | piece: a name with `secret` as a whole word between `_`, `.` or the ends of the name, then RX-095 |
| RX-097 | `lib/diff/constants/secret/rule-builders.ts` | built: the catch-all `*_secret` rule (GENERIC_SECRET): RX-096 + RX-093, in any case |
| RX-098 | `lib/diff/constants/secret/rule-builders.ts` | piece: whatever is left of the name after the part a rule looks for; may be empty |
| RX-099 | `lib/diff/constants/secret/rule-builders.ts` | piece: lookahead: the value isn't a public SSH key, which is no secret |
| RX-100 | `lib/diff/constants/secret/rule-builders.ts` | built: a name that contains `core`, then `afterCore` (RX-098 + RX-095 unless given), then RX-093, in any case |
| RX-101 | `lib/diff/constants/secret/rules.ts` | the header line of a private key of any type |
| RX-102 | `lib/diff/constants/secret/rules.ts` | an AWS access key ID: AKIA (or ASIA, temporary) and exactly 16 capitals or digits |
| RX-103 | `lib/diff/constants/secret/rules.ts` | a GitHub token: ghp_, gho_, ghu_, ghs_, ghr_ or github_pat_ and 20 or more characters |
| RX-104 | `lib/diff/constants/secret/rules.ts` | a Slack token: xox, a type letter, `-` and 10 or more characters |
| RX-105 | `lib/diff/constants/secret/rules.ts` | a live Stripe key, secret (sk) or restricted (rk), with 16 or more characters |
| RX-106 | `lib/diff/constants/secret/rules.ts` | a JWT: its header and payload both start with `eyJ`, each with 10 or more characters after |
| RX-107 | `lib/diff/constants/secret/rules.ts` | a GitHub token |
| RX-108 | `lib/diff/constants/secret/rules.ts` | an AWS secret, including AWS_SECRET_ACCESS_KEY |
| RX-109 | `lib/diff/constants/secret/rules.ts` | an AWS access key |
| RX-110 | `lib/diff/constants/secret/rules.ts` | an encryption key |
| RX-111 | `lib/diff/constants/secret/rules.ts` | an OAuth token |
| RX-112 | `lib/diff/constants/secret/rules.ts` | a Stripe secret or API key |
| RX-113 | `lib/diff/constants/secret/rules.ts` | a Slack token, optionally with words in between, as in slack_bot_token |
| RX-114 | `lib/diff/constants/secret/rules.ts` | a JWT signing secret |
| RX-115 | `lib/diff/constants/secret/rules.ts` | RX-100 for each keyword in RX-070, where an SSH keyword must end the name |
| RX-116 | `lib/diff/constants/secret/rules.ts` | RX-100 for each keyword in RX-068 |
| RX-117 | `lib/diff/constants/secret/rules.ts` | RX-100 for each keyword in RX-067 |
| RX-118 | `lib/diff/util/strip-comment.ts` | one whitespace character (in practice a space or tab) |

## Left uncommented as trivial

Plain words, literal paths or extensions, and since 2026-12-03 anything under 10 characters:

`/\.snap$/i`, `/^docs\//i` (blast-radius.ts); `/^\.npmrc$/`, `/\/\.github\/workflows\//`, `/\/\.circleci\//`, `/\/jenkinsfile$/` (paths.ts); `/\bdangerouslySetInnerHTML\b/`, `/\bchild_process\b/` (change-detection.ts); `/^\.envrc$/` (secret scan)

## Notes for the deep dive

Collected in `POLISH-TASKS.md` P15.
