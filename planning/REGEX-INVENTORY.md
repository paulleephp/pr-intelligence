# Regex Inventory

Every non-trivial regex in the app, numbered `RX-nnn` and commented in the code (`// RX-nnn: …`). Built for the user's regex deep dive and readability refactor (`POLISH-TASKS.md` P15). Source: P14 (#58), RX-001 to RX-066, and P7 (#75), RX-067 to RX-118 (the secret scan, split into `lib/diff/constants/secret/`).

- **Keyword lists** (RX-067 to RX-070) get one number each: they're plain words that only become regexes in RX-100. RX-118 (`/\s/`) is numbered only because P7's brief named its file.
- **Short regexes aren't numbered (user, 2026-12-03):** a regex under 10 characters needs no comment and no number (CODER.md §13). Existing numbers stay.
- **Retired numbers:** RX-045, RX-046, RX-047, RX-054, RX-055 and RX-056 went with R006/R011 (P19, #64). RX-062, RX-074, RX-076 to RX-081, RX-085, RX-086 and RX-089 to RX-091 went with the JS/TS-only change (S7-T22, #145); `ENV_FILE_PATTERN`, `REQUIREMENTS_FILENAME_PATTERN` and `OPTIONAL_SUFFIX` moved to `lib/diff/regex/paths.ts`, reviewed and unnumbered. Numbers aren't reused.
- **Numbers mark regexes not yet reviewed (user, 2026-12-08):** a regex keeps its number when it's converted to `verboseRegex` (marked "(verboseRegex)" in the File column). The user removes the number, in the code, while reviewing the regex by hand; mochi then takes its row out of this list. Numbers aren't reused. Reviewed so far: RX-001 to RX-037 (#134, #136, #139, #142), RX-071 to RX-092 and RX-094 to RX-096, RX-098, RX-099 (#144) and RX-066 (user, 2026-12-09: simple enough to stay a plain regex, no conversion).
- **New regexes:** the PR that adds one numbers and comments it (CODER.md §13) and lists it for mochi to add here.
- **Find a regex in code:** search for its number, e.g. `RX-027`. File names are listed rather than line numbers, which drift.

## Inventory

| # | File | What it matches |
|---|------|-----------------|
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
| RX-062 | retired | ~~a comma and any spaces at the end of a line~~ Removed with R005 (S7-T22, #145) |
| RX-063 | `lib/diff/util/is-binary.ts` | git's "Binary files … differ" line, on any line of the patch (`m` flag) |
| RX-064 | `lib/diff/regex/patch.ts` (verboseRegex) | a hunk header; captures the start line in the new file |
| RX-065 | `lib/diff/regex/patch.ts` (verboseRegex) | a `--- a/…`, `+++ b/…` or `/dev/null` file header line |
| RX-067 | `lib/diff/constants/patterns.ts` | piece: names that hold an API key or token |
| RX-068 | `lib/diff/constants/patterns.ts` | piece: names that hold a password or a secret key |
| RX-069 | `lib/diff/constants/patterns.ts` | piece: names that hold a private key |
| RX-070 | `lib/diff/constants/patterns.ts` | piece: names that hold an SSH key or its passphrase, plus RX-069 |
| RX-093 | `lib/diff/regex/secret/literals.ts` (verboseRegex) | `LITERAL_AFTER`: a hard-coded quoted value in JS/TS code (one regex since #145; the config and shell kinds were retired) |
| RX-097 | `lib/diff/constants/secret/rule-builders.ts` (verboseRegex) | built: the catch-all `*_secret` rule (`GENERIC_SECRET_RULE`, one rule since #145): a name with `secret` as a whole word, then `LITERAL_AFTER` (RX-093), in any case |
| RX-100 | `lib/diff/constants/secret/rule-builders.ts` (verboseRegex) | built: a secret-sounding name (containing the rule's name part) assigned a hard-coded value (`LITERAL_AFTER`, RX-093), in any case; one rule per name since #145. Redesigned as data in S7-T23 |
| RX-101 | `lib/diff/constants/secret/rules.ts` | the header line of a private key of any type |
| RX-102 | `lib/diff/constants/secret/rules.ts` | an AWS access key ID: AKIA (or ASIA, temporary) and exactly 16 capitals or digits |
| RX-103 | `lib/diff/constants/secret/rules.ts` | a GitHub token: ghp_, gho_, ghu_, ghs_, ghr_ or github_pat_ and 20 or more characters |
| RX-104 | `lib/diff/constants/secret/rules.ts` | a Slack token: xox, a type letter, `-` and 10 or more characters |
| RX-105 | `lib/diff/constants/secret/rules.ts` | a live Stripe key, secret (sk) or restricted (rk), with 16 or more characters |
| RX-106 | `lib/diff/constants/secret/rules.ts` | a JWT: its header and payload both start with `eyJ`, each with 10 or more characters after |
| RX-107 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | a GitHub token |
| RX-108 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | an AWS secret, including AWS_SECRET_ACCESS_KEY |
| RX-109 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | an AWS access key |
| RX-110 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | an encryption key |
| RX-111 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | an OAuth token |
| RX-112 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | a Stripe secret or API key |
| RX-113 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | a Slack token, optionally with words in between, as in slack_bot_token |
| RX-114 | `lib/diff/constants/secret/rules.ts` (verboseRegex) | a JWT signing secret |
| RX-115 | `lib/diff/constants/secret/rules.ts` | RX-100 for each keyword in RX-070, where an SSH keyword must end the name |
| RX-116 | `lib/diff/constants/secret/rules.ts` | RX-100 for each keyword in RX-068 |
| RX-117 | `lib/diff/constants/secret/rules.ts` | RX-100 for each keyword in RX-067 |
| RX-118 | `lib/diff/util/strip-comment.ts` | one whitespace character (in practice a space or tab) |
| RX-121 | `lib/diff/regex/paths.ts` (verboseRegex) | files to review: a GitHub Actions workflow folder |
| RX-122 | `lib/diff/regex/paths.ts` (verboseRegex) | files to review: a terraform, k8s, kubernetes or helm folder |
| RX-123 | `lib/diff/regex/paths.ts` (verboseRegex) | files to review: a docker-compose file |
| RX-124 | `lib/diff/regex/paths.ts` (verboseRegex) | files to review: a Terraform file extension |
| RX-125 | `lib/diff/regex/paths.ts` (verboseRegex) | files to review: a Helm chart file under `charts/<name>/` |

## Left uncommented as trivial

Plain words, literal paths or extensions, and since 2026-12-03 anything under 10 characters:

`/\.snap$/i`, `/^docs\//i` (blast-radius.ts); `/^\.npmrc$/`, `/\/\.github\/workflows\//`, `/\/\.circleci\//`, `/\/jenkinsfile$/` (paths.ts); `/\bdangerouslySetInnerHTML\b/`, `/\bchild_process\b/` (change-detection.ts); `/^\.envrc$/` (secret scan)

## Notes for the deep dive

Collected in `POLISH-TASKS.md` P15.
