import { QUOTE } from '../common'
import { verboseRegex } from '../verbose'

// splitCamelCase() writes `clientSecret` as `client_Secret`, so the name rules only need to know
// snake_case. CAMEL_CASE_SEGMENTS finds the parts of a line it looks at, in this order: a quoted key
// (split), any other quoted text (left alone), and a word boundary in the rest of the line (split).

// Also part of the segment regexes.
//   Matches: the `t` before `S` in `clientSecret`  Doesn't match: `SSOConfig`
const LOWER_BEFORE_CAPITAL = verboseRegex`
  [a-z0-9]      # a lower-case letter or digit
  (?= [A-Z] )   # right before a capital
`
export const CAMEL_CASE_BOUNDARY = verboseRegex('g')`${LOWER_BEFORE_CAPITAL}`

// The captured quote tells splitCamelCase() that it's a key.
//   Matches: `"stripeSecretKey"` in `headers["stripeSecretKey"] = …`
//   Doesn't match: `"abC"` in `const clientSecret = "abC";`
const QUOTED_KEY = verboseRegex`
  ( ${QUOTE} )               # opening quote, captured as group 1
  [^"'\`\n]*                 # the key: no quote, backtick or newline
  \1                         # the same closing quote
  (?=                        # then an optional ] and spaces, and
    \]? \s*
    (?: : | =(?!=) )         #   : or = (not ==)
  )
`

// Group 2, because QUOTED_KEY has group 1.
//   Matches: `"abC"` in `const clientSecret = "abC";`
//   Doesn't match: `clientSecret`
const QUOTED_TEXT = verboseRegex`
  ( ${QUOTE} )               # opening quote, captured as group 2
  .*?                        # any text, as little as possible
  (?: \2 | $ )               # up to the same quote, or the end of the line
`

// Matches: the `t` before `S`, and `"abC"`, in `const clientSecret = "abC";`
//   Doesn't match: `const SSOConfig = 1;`
export const CAMEL_CASE_SEGMENTS = verboseRegex('g')`
  ${QUOTED_KEY}               # a quoted key (split)
  |
  ${QUOTED_TEXT}              # or other quoted text (left alone)
  |
  ${LOWER_BEFORE_CAPITAL}     # or a camelCase boundary (split)
`
