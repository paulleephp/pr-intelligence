import type { SecretFileKind } from '@/types/diff/secret'
import { QUOTE, QUOTE_OR_BACKTICK } from '../common'
import { verboseRegex } from '../verbose'

// What counts as a hard-coded value after `name =` or `name:`. In code it must be quoted. In config
// files (.env, YAML and similar) and shell scripts it may also be unquoted. A value read from
// somewhere else ($VAR, ${…}, process.env, a function call) never counts.

// RX-084: lookahead for code: the value isn't a template that starts with `${`. A plain `$` is
//   just text in JS.
//   Matches: `"$uperS3cretValue"`  Doesn't match: `${prefix}-abcd` in backticks
//   (rules.R007.generic-secret.test.ts)
const INTERPOLATION = verboseRegex`
  (?! ${QUOTE_OR_BACKTICK}? \$\{ )   # not an optional quote, then $ and {
`

// RX-085: lookahead for config files: the value isn't `$VAR` or `${VAR}`, quoted or not.
//   Matches: `abcd1234`  Doesn't match: `"$VAULT_SECRET"`  (rules.R007.unquoted-values.test.ts)
const CONFIG_VARIABLE = verboseRegex`
  (?! ${QUOTE_OR_BACKTICK}? \$ [{A-Za-z_] )   # not an optional quote, then $ and { or a name
`

// RX-086: lookahead for shell scripts: the value isn't `$VAR`, `${VAR}`, `$(command)` or a
//   command in backticks.
//   Matches: `abcd1234`  Doesn't match: `$(vault read -field=value secret/app)`
//   (rules.R007.unquoted-values.test.ts)
const SHELL_REFERENCE = verboseRegex`
  (?!
    ${QUOTE}?            # an optional quote (a backtick is a command, below)
    (?:
      \$ [{(A-Za-z_]     # $ and a name, { or (
      | \`               # or a command in backticks
    )
  )
`

// RX-087: lookahead: the value doesn't start with a word that can't be a secret: a boolean, a
//   type, `process.env`, `await`, `new` and so on. A quoted word still counts.
//   Matches: `"true"`  (rules.R007.camel-case.test.ts)
//   Doesn't match: `true`  (rules.R007.generic-secret.test.ts)
const NON_LITERAL_WORDS = verboseRegex`
  (?!
    (?:
      process\.env | env\(                                  # an environment read
      | true | false | null | undefined                     # a literal
      | string | number | boolean                           # a type
      | await | new | yield | typeof | require | import     # an expression
    )
    \b
  )
`

// RX-088: quoted text of 4 or more characters. It ends at the same quote, or at the end of the
//   line, because a long line is cut. `\1` is the opening quote: the only group in the built regexes.
//   Matches: `"abcd"`, `"abcdefg` at the end of a line  (rules.R007.long-lines.test.ts)
//   Doesn't match: `"abc"`  (rules.R007.keyword-decisions.test.ts)
const QUOTED_VALUE = verboseRegex`
  ( ${QUOTE_OR_BACKTICK} )   # opening quote, captured as group 1
  [^"'\`\n]{4,}              # 4 or more characters: no quote, backtick or newline
  (?: \1 | $ )               # the same closing quote, or the end of a cut line
`

// RX-089: QUOTED_VALUE without backticks, which run a command in a shell script.
//   Matches: `"hunter2xyz"`  Doesn't match: a command in backticks
//   (rules.R007.keyword-names.test.ts)
const SHELL_QUOTED_VALUE = verboseRegex`
  ( ${QUOTE} )               # opening quote, captured as group 1
  [^"'\`\n]{4,}              # 4 or more characters: no quote, backtick or newline
  (?: \1 | $ )               # the same closing quote, or the end of a cut line
`

// RX-090: names joined by dots, so a setting that is read, not a secret.
//   Matches: `settings.oauth.secret`  Doesn't match: `abcd1234`
//   (rules.R007.unquoted-values.test.ts)
const DOTTED_REFERENCE = verboseRegex`
  [A-Za-z_$] [\w$]*             # a name
  (?: \. [A-Za-z_$] [\w$]* )+   # then .name, once or more
  (?: [\s,;#}] | $ )            # then a space, comma, ;, #, } or the end
`

// RX-091: an unquoted value of 4 or more characters that isn't DOTTED_REFERENCE. Only `,`, `;`,
//   `#`, `}`, `//` or the end of the line may follow it.
//   Matches: `hunter2xyz`  Doesn't match: `hunter2xyz db`  (rules.R007.keyword-decisions.test.ts)
const BARE_VALUE = verboseRegex`
  (?! ${DOTTED_REFERENCE} )         # not a dotted setting name
  [^\s"'\`,;(){}]{4,}               # 4 or more characters: no space, quote, backtick , ; ( ) { }
  (?=                               # followed only by
    \s* (?: $ | [,;#}] | // )       #   the end, comma, ;, #, } or a // comment
  )
`

// RX-092: lookahead: no single `|` after the value, which would make it a union of TypeScript
//   literal types. Code only: in a shell script `|` is a pipe. `||` is fine.
//   Matches: `"hashed";`  Doesn't match: `"plain" | "hashed";`
//   (rules.R007.keyword-decisions.test.ts)
const NOT_UNION = verboseRegex`
  (?! \s* \| (?!\|) )   # not a single |
`

// Per file kind: what a hard-coded value looks like, and which references to other values to skip.
const ASSIGNED_LITERAL: Record<SecretFileKind, { value: RegExp; reference: RegExp }> = {
  code: { value: QUOTED_VALUE, reference: INTERPOLATION },
  config: { value: verboseRegex`${QUOTED_VALUE} | ${BARE_VALUE}`, reference: CONFIG_VARIABLE },
  shell: { value: verboseRegex`${SHELL_QUOTED_VALUE} | ${BARE_VALUE}`, reference: SHELL_REFERENCE },
}
export const SECRET_FILE_KINDS = Object.keys(ASSIGNED_LITERAL) as SecretFileKind[]

// RX-093: a hard-coded value for one file kind: its reference lookahead, NON_LITERAL_WORDS, its
//   value and, in code, NOT_UNION. Returned as pattern text, because rule-builders.ts still
//   joins strings.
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
