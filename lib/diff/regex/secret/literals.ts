import type { SecretFileKind } from '@/types/diff/secret'
import { QUOTE, SHELL_QUOTE } from '../common'
import { verboseRegex } from '../verbose'

// What counts as a hard-coded value after `name =` or `name:`. In code it must be quoted. In config
// files (.env, YAML and similar) and shell scripts it may also be unquoted. A value read from
// somewhere else ($VAR, ${…}, process.env, a function call) never counts.

// RX-084: for code. A plain `$` is just text in JS.
//   Matches: `"$uperS3cretValue"`  Doesn't match: `${prefix}-abcd` in backticks
//   (rules.R007.generic-secret.test.ts)
const INTERPOLATION = verboseRegex`
  (?!             # not
    ${QUOTE}?     #   an optional quote,
    \$\{          #   then $ and {
  )
`

// RX-085: for config files.
//   Matches: `abcd1234`  Doesn't match: `"$VAULT_SECRET"`  (rules.R007.unquoted-values.test.ts)
const CONFIG_VARIABLE = verboseRegex`
  (?!             # not
    ${QUOTE}?     #   an optional quote,
    \$            #   then $
    [{A-Za-z_]    #   and { or the start of a name
  )
`

// RX-086: for shell scripts.
//   Matches: `abcd1234`  Doesn't match: `$(vault read -field=value secret/app)`
//   (rules.R007.unquoted-values.test.ts)
const SHELL_REFERENCE = verboseRegex`
  (?!
    ${SHELL_QUOTE}?      # an optional quote (a backtick is a command, below)
    (?:
      \$ [{(A-Za-z_]     # $ and a name, { or (
      |
      \`                 # or a command in backticks
    )
  )
`

// RX-087: words that can't be a secret. A quoted word still counts.
//   Matches: `"true"`  (rules.R007.camel-case.test.ts)
//   Doesn't match: `true`  (rules.R007.generic-secret.test.ts)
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

// RX-088: `\1` is the opening quote: the only group in the built regexes.
//   Matches: `"abcd"`, `"abcdefg` at the end of a line  (rules.R007.long-lines.test.ts)
//   Doesn't match: `"abc"`  (rules.R007.keyword-decisions.test.ts)
const QUOTED_VALUE = verboseRegex`
  ( ${QUOTE} )              # opening quote, captured as group 1
  [^"'\`\n]{4,}             # 4 or more characters: no quote, backtick or newline
  (?:                       # then
    \1                      #   the same closing quote
    |
    $                       #   or the end of a cut line
  )
`

// RX-089: QUOTED_VALUE for shell scripts.
//   Matches: `"hunter2xyz"`  Doesn't match: a command in backticks
//   (rules.R007.keyword-names.test.ts)
const SHELL_QUOTED_VALUE = verboseRegex`
  ( ${SHELL_QUOTE} )        # opening quote, captured as group 1
  [^"'\`\n]{4,}             # 4 or more characters: no quote, backtick or newline
  (?:                       # then
    \1                      #   the same closing quote
    |
    $                       #   or the end of a cut line
  )
`

// RX-090: a setting that is read, not a secret.
//   Matches: `settings.oauth.secret`  Doesn't match: `abcd1234`
//   (rules.R007.unquoted-values.test.ts)
const DOTTED_REFERENCE = verboseRegex`
  [A-Za-z_$]                # a name: a letter, _ or $,
  [\w$]*                    #   then any letters, digits, _ or $
  (?:                       # then, once or more,
    \. [A-Za-z_$] [\w$]*    #   a dot and another name
  )+
  (?:                       # then
    [\s,;#}]                #   a space, comma, ;, # or }
    |
    $                       #   or the end of the line
  )
`

// RX-091
//   Matches: `hunter2xyz`  Doesn't match: `hunter2xyz db`  (rules.R007.keyword-decisions.test.ts)
const BARE_VALUE = verboseRegex`
  (?! ${DOTTED_REFERENCE} )   # not a dotted setting name
  [^\s"'\`,;(){}]{4,}         # 4 or more characters: no space, quote, backtick , ; ( ) { }
  (?=                         # followed only by
    \s*                       #   any spaces, then
    (?:
      $                       #   the end of the line
      |
      [,;#}]                  #   or a comma, ;, # or }
      |
      //                      #   or a // comment
    )
  )
`

// RX-092: a single `|` would make the value a union of TypeScript literal types. Code only: in a
//   shell script `|` is a pipe.
//   Matches: `"hashed";`  Doesn't match: `"plain" | "hashed";`
//   (rules.R007.keyword-decisions.test.ts)
const NOT_UNION = verboseRegex`
  (?!          # not
    \s* \|     #   a |, after any spaces,
    (?!\|)     #   that isn't the first of ||
  )
`

// Per file kind: what a hard-coded value looks like, and which references to other values to skip.
const ASSIGNED_LITERAL: Record<SecretFileKind, { value: RegExp; reference: RegExp }> = {
  code: { value: QUOTED_VALUE, reference: INTERPOLATION },
  config: { value: verboseRegex`${QUOTED_VALUE} | ${BARE_VALUE}`, reference: CONFIG_VARIABLE },
  shell: { value: verboseRegex`${SHELL_QUOTED_VALUE} | ${BARE_VALUE}`, reference: SHELL_REFERENCE },
}
export const SECRET_FILE_KINDS = Object.keys(ASSIGNED_LITERAL) as SecretFileKind[]

// RX-093: a hard-coded value for one file kind. Returned as pattern text, because rule-builders.ts
//   still joins strings.
//   Matches: `"hunter2xyz"` in code, `hunter2xyz` in `.env`
//   Doesn't match: `hunter2xyz` in code  (rules.R007.keyword-names.test.ts)
export const literalAfter = (fileKind: SecretFileKind): string => {
  const { value, reference } = ASSIGNED_LITERAL[fileKind]
  const notUnion = fileKind === 'code' ? NOT_UNION : ''
  return verboseRegex`
    ${reference}           # not a reference to another value
    ${NON_LITERAL_WORDS}   # not a word that can't be a secret
    (?: ${value} )         # the value
    ${notUnion}            # in code: not a union of literal types
  `.source
}
