import { verboseRegex } from '../verbose'
import { LITERAL_AFTER } from './literals'

// The name side of the R007 name rules: the name, and what joins it to its value. The rules
// themselves are plain data (constants/secret/rules.ts), checked against the names this finds.

// Matches: `: string` in `const password: string = "hunter2xyz";`
//   Doesn't match: `: string | undefined`
const TYPE_ANNOTATION = verboseRegex`
  (?:                 # an optional TypeScript type:
    \??               #   an optional ?
    \s* : \s*         #   a colon
    [\w.$<>[\]]+      #   a type: letters, digits, _ . $ < > [ ]
  )?
`

// What joins a name to its value.
//   Matches: `'] = ` in `config['password'] = 'hunter2xyz';`
//   Doesn't match: ` == ` in `if (secret == "abcd") {}`
export const ASSIGNMENT = verboseRegex`
  ["']? \]?                   # the closing quote and ] of a key, if there are any
  \s*
  (?:
    ${TYPE_ANNOTATION}        # an optional type,
    \s*
    (?: \?\? | \|\| | && )?   # then an optional ?? || or &&
    = (?!=)                   # and = (not ==)
    |
    :=?                       # or : or :=
  )
  \s*
`

// A type alias, as in `type Secret = "a" | "b"`, isn't a secret.
export const NOT_AFTER_TYPE = verboseRegex`
  (?<! \btype \s+ )   # not preceded by the word type and 1 or more whitespace characters
`

// Matches: `client_secret = `, `webhook.secret = `  Doesn't match: `secretary: `
export const SECRET_NAME = verboseRegex`
  ${NOT_AFTER_TYPE}    # not preceded by the word type and whitespace (a type alias)
  \b                   # a word boundary
  (?: [\w.]* [_.] )?   # an optional start of the name, ending in _ or .
  secret               # secret as a whole word
  (?: [_.] [\w.]* )?   # an optional rest of the name, starting with _ or .
  ${ASSIGNMENT}
`

// Each name assigned a hard-coded value, with that value. The lookahead keeps the value out of
// the match, so a name inside the value is still found. The name is a whole run of letters,
// digits, `_` and `.`: ASSIGNMENT can't start with one of them.
//   Matches: `gh_token` (value `"abcd1234"`) in `const gh_token = "abcd1234";`
//   Doesn't match: `const gh_token = process.env.GH_TOKEN;`  (rules.R007.*.test.ts)
export const ASSIGNED_NAME = verboseRegex('gi')`
  (?<! [\w.] )               # the start of a name
  (?<name> [\w.]+ )          # the name, captured
  (?=
    ${ASSIGNMENT}            # then = or : (ASSIGNMENT)
    (?<value>
      ${LITERAL_AFTER}       # and a hard-coded value (LITERAL_AFTER), captured
    )
  )
`

// RX-113: the Slack token name, optionally with words in between, as in slack_bot_token. Run on
//   a name alone (ASSIGNED_NAME's name); a `.` can't sit inside the words in between.
//   Matches: `slack_webhook_token`  Doesn't match: `slack_b.x_token`  (rules.R007.named-rules.test.ts)
export const SLACK_TOKEN_NAME = verboseRegex`
  slack [_.]           # slack, then _ or .
  (?:
    \w+ [_.]           # optionally words in between, then _ or .
  )?
  token
`
