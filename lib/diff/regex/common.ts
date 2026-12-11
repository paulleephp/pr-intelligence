import { verboseRegex } from './verbose'

// Pieces shared by regexes in more than one topic file (CODER.md §13).

// A single quote, double quote or backtick.
export const QUOTE = verboseRegex`["'\`]`

// A single or double quote, not a backtick, which runs a command in a shell script.
export const SHELL_QUOTE = verboseRegex`['"]`

// Used by the `.env`, tsconfig and Dockerfile names (paths.ts) and the `.env` file kind
//   (secret/file-kinds.ts).
//   Matches: `.production` in `.env.production`  Doesn't match: `rc` in `.envrc`
//   (rules.R009.test.ts, rules.R007.unquoted-values.test.ts)
export const OPTIONAL_SUFFIX = verboseRegex`
  (?:          # an optional suffix:
    \.         #   a dot
    [\w-]+     #   then letters, digits, _ or -, such as production or build
  )?
`
