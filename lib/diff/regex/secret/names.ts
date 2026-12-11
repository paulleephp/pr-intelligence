import { QUOTE } from '../common'
import { verboseRegex } from '../verbose'

// The name side of the R007 name rules: the name, and what joins it to its value. The rules are
// put together in constants/secret/rule-builders.ts.

// RX-094
//   Matches: `: string` in `const password: string = "hunter2xyz";`
//   Doesn't match: `: string | undefined`
const TYPE_ANNOTATION = verboseRegex`
  (?:                 # an optional TypeScript type:
    \??               #   an optional ?
    \s* : \s*         #   a colon
    [\w.$<>[\]]+      #   a type: letters, digits, _ . $ < > [ ]
  )?
`

// RX-095: what joins a name to its value.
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

// RX-096
//   Matches: `client_secret = `, `webhook.secret = `  Doesn't match: `secretary: `
export const SECRET_NAME = verboseRegex`
  ${NOT_AFTER_TYPE}    # not preceded by the word type and whitespace (a type alias)
  \b                   # a word boundary
  (?: [\w.]* [_.] )?   # an optional start of the name, ending in _ or .
  secret               # secret as a whole word
  (?: [_.] [\w.]* )?   # an optional rest of the name, starting with _ or .
  ${ASSIGNMENT}
`

// RX-098: whatever is left of the name after the part a rule looks for; may be empty.
//   Matches: `_id` in `aws_access_key_id`
//   Doesn't match: `-prod` in `password-prod`
export const REST_OF_NAME = verboseRegex`[\w.]*`

// RX-099: a public SSH key isn't a secret.
//   Matches: `"abcd1234efgh5678"`  Doesn't match: `"ssh-ed25519 AAAAC3Nza…"`
export const NOT_PUBLIC_KEY = verboseRegex`
  (?!                                          # not
    ${QUOTE}?                                  #   an optional quote,
    (?: ssh-rsa | ssh-ed25519 | ecdsa-sha2- )  #   then a public key type
  )
`
