import type { SecretFileKind } from '@/types/diff/secret'
import { QUOTE_OR_BACKTICK } from '../common'
import { verboseRegex } from '../verbose'

// splitCamelCase() writes `clientSecret` as `client_Secret`, so the name rules only need to know
// snake_case. CAMEL_CASE_SEGMENTS finds the parts of a line it looks at, in this order: a quoted key
// (split), any other quoted text (left alone), an unquoted value in config and shell files (left
// alone), and a word boundary in the rest of the line (split).

// RX-071: a lower-case letter or digit right before a capital. Also part of the segment regexes.
//   Matches: the `t` before `S` in `clientSecret`  Doesn't match: `SSOConfig`  (rules.R007.camel-case.test.ts)
const LOWER_BEFORE_CAPITAL = verboseRegex`
  [a-z0-9]      # a lower-case letter or digit
  (?= [A-Z] )   # right before a capital
`
export const CAMEL_CASE_BOUNDARY = verboseRegex('g')`${LOWER_BEFORE_CAPITAL}`

// RX-072: a quoted string followed by `:` or `=` (not `==`), with an optional `]` in between.
//   Captures the quote, which tells splitCamelCase() that it's a key.
//   Matches: `"stripeSecretKey"` in `headers["stripeSecretKey"] = …`
//   Doesn't match: `"abC"` in `const clientSecret = "abC";`  (rules.R007.camel-case.test.ts)
const QUOTED_KEY = verboseRegex`
  ( ${QUOTE_OR_BACKTICK} )   # opening quote, captured as group 1
  [^"'\`\n]*                 # the key: no quote, backtick or newline
  \1                         # the same closing quote
  (?=                        # then an optional ] and spaces, and
    \]? \s*
    (?: : | =(?!=) )         #   : or = (not ==)
  )
`

// RX-073: any other quoted text, up to the same quote or the end of the line. Captures the quote
//   as group 2, because QUOTED_KEY has group 1.
//   Matches: `"abC"` in `const clientSecret = "abC";`
//   Doesn't match: `clientSecret`  (rules.R007.camel-case.test.ts)
const QUOTED_TEXT = verboseRegex`
  ( ${QUOTE_OR_BACKTICK} )   # opening quote, captured as group 2
  .*?                        # any text, as little as possible
  (?: \2 | $ )               # up to the same quote, or the end of the line
`

// RX-074: `=` or `:` and the unquoted value after it, up to the next space. Not a value that
//   starts with a quote, `{` or `[`.
//   Matches: `=myTestPw9` in `DB_PASSWORD=myTestPw9`  (rules.R007.camel-case.test.ts)
//   Doesn't match: `: "abC"` in `clientSecret: "abC"` (no test)
const UNQUOTED_VALUE = verboseRegex`
  [=:] \s*        # = or :, then any spaces
  [^\s"'\`{[]     # a value that doesn't start with a space, quote, backtick, { or [
  \S*             # up to the next space
`

// RX-075: the parts of a line of code.
//   Matches: the `t` before `S`, and `"abC"`, in `const clientSecret = "abC";`
//   Doesn't match: `const SSOConfig = 1;`  (rules.R007.camel-case.test.ts)
const CODE_SEGMENTS = verboseRegex('g')`
  ${QUOTED_KEY}               # a quoted key (split)
  | ${QUOTED_TEXT}            # or other quoted text (left alone)
  | ${LOWER_BEFORE_CAPITAL}   # or a camelCase boundary (split)
`

// RX-076: the parts of a config or shell line: as in code, plus an unquoted value.
//   Matches: the `t` before `S`, and `=abcd1234efgh5678`, in `clientSecret=abcd1234efgh5678`
//   (rules.R007.camel-case.test.ts)  Doesn't match: `SSO` (no test)
const CONFIG_SEGMENTS = verboseRegex('g')`
  ${QUOTED_KEY}               # a quoted key (split)
  | ${QUOTED_TEXT}            # or other quoted text (left alone)
  | ${UNQUOTED_VALUE}         # or an unquoted value (left alone)
  | ${LOWER_BEFORE_CAPITAL}   # or a camelCase boundary (split)
`

export const CAMEL_CASE_SEGMENTS: Record<SecretFileKind, RegExp> = {
  code: CODE_SEGMENTS,
  config: CONFIG_SEGMENTS,
  shell: CONFIG_SEGMENTS,
}
