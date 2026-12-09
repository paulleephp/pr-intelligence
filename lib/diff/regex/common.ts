import { verboseRegex } from './verbose'

// Pieces shared by regexes in more than one topic file (CODER.md §13).

// A single or double quote.
export const QUOTE = verboseRegex`['"]`

// A single quote, double quote or backtick.
export const QUOTE_OR_BACKTICK = verboseRegex`["'\`]`

// An optional suffix such as `.production` or `.build`. Used by the `.env`, tsconfig and Dockerfile
//   names (paths.ts) and the `.env` file kind (secret/file-kinds.ts).
//   Matches: `.production` in `.env.production`  Doesn't match: `rc` in `.envrc`
//   (rules.R009.test.ts, rules.R007.unquoted-values.test.ts)
export const OPTIONAL_SUFFIX = verboseRegex`
  (?: \. [\w-]+ )?
`
