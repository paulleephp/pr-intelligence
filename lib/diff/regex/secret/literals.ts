import { QUOTE } from '../common'
import { verboseRegex } from '../verbose'

// What counts as a hard-coded value after `name =` or `name:`: a quoted value. A value read from
// somewhere else (${…}, process.env, a function call) never counts.

// A plain `$` is just text in JS.
//   Matches: `"$uperS3cretValue"`  Doesn't match: `${prefix}-abcd` in backticks
const INTERPOLATION = verboseRegex`
  (?!             # not
    ${QUOTE}?     #   an optional quote,
    \$\{          #   then $ and {
  )
`

// Words that can't be a secret. A quoted word still counts.
//   Matches: `"true"`
//   Doesn't match: `true`
const NON_LITERAL_WORDS = verboseRegex`
  (?!
    (?:
      process\.env | env\(                                # an environment read
      |
      true | false | null | undefined                     # a literal
      |
      string | number | boolean                           # a type
      |
      await | new | yield | typeof | require | import     # an expression
    )
    \b
  )
`

// A named group, so the regex that captures a name and its value can hold it too.
//   Matches: `"abcd"`, `"abcdefg` at the end of a line
//   Doesn't match: `"abc"`
const QUOTED_VALUE = verboseRegex`
  (?<quote> ${QUOTE} )      # opening quote, captured as quote
  [^"'\`\n]{4,}             # 4 or more characters: no quote, backtick or newline
  (?:                       # then
    \k<quote>               #   the same closing quote
    |
    $                       #   or the end of a cut line
  )
`

// A single `|` would make the value a union of TypeScript literal types.
//   Matches: `"hashed";`  Doesn't match: `"plain" | "hashed";`
const NOT_UNION = verboseRegex`
  (?!          # not
    \s* \|     #   a |, after any spaces,
    (?!\|)     #   that isn't the first of ||
  )
`

// A hard-coded value: the piece of every name rule after the assignment
//   (ASSIGNED_NAME in names.ts and GENERIC_SECRET_RULE). Only JS/TS files are scanned, so the value must be quoted.
//   Matches: `"hunter2xyz"`  Doesn't match: `hunter2xyz`, `process.env.TOKEN`
export const LITERAL_AFTER = verboseRegex`
  ${INTERPOLATION}         # not a template interpolation
  ${NON_LITERAL_WORDS}     # not a word that can't be a secret
  (?: ${QUOTED_VALUE} )    # a quoted value
  ${NOT_UNION}             # not a union of literal types
`

// Two or more words: a space between two non-space characters. R03's name rules skip such a value
//   as UI text (S8-C9, util/ui-text.ts).
//   Matches: `Your password`  Doesn't match: ` hunter2 `
export const MULTI_WORD = /\S\s+\S/
