import { QUOTE } from './common'
import { verboseRegex } from './verbose'

// One require("…") call, maybe a property of what it returns (`.default`), but not a call on it.
const REQUIRE = verboseRegex`
  require \s* \(
  \s* ${QUOTE} [^)]* \)             # the module name, quoted
  (?: \. [\w$]+ )*                  # maybe .default or .promises
`

// A line that only brings a module in, or a line of an import spread over several lines.
// R04, R05 and R08 report the line that uses it instead, when the file has one
// (lib/diff/util/first-non-import-match.ts).
export const IMPORT_LINE = verboseRegex`
  ^ \s*
  (?:
    import \b                       # an import statement
    (?!                             # but not a dynamic import( call
      \s* \(
    )
    | export \b .* \b from \s*      # a re-export from a module
    ${QUOTE}
    | \} \s* from \s*               # the last line of an import over several lines
    ${QUOTE}
    | (?: type \s+ )?               # a line inside its braces: one name, maybe a type
    \w+
    (?: \s+ as \s+ \w+ )?           #   maybe renamed
    \s* (?: , \s* )? $              #   and a comma, and nothing else
    | (?:                           # or a CommonJS import, after
      (?:
        (?: const | let | var ) \b  #   a declaration,
        [^=]* =
        | (?: module \. )?          #   an assignment to module.exports or exports.x,
        exports (?: \. [\w$]+ )* \s* =
        | \} \s* =                  #   the last line of a destructuring over several lines,
        | [\w$]+ \s* =              #   or a later name of a declaration over several lines
      )
      \s*
    )?
    ${REQUIRE}                      # one require(…), maybe a property of it but no call
    (?:                             # maybe more names of the same declaration
      \s* , \s* [\w$]+ \s* = \s* ${REQUIRE}
    )*
    \s* (?: [;,] \s* )? $           # then ; or , and nothing else
  )
`

// One name with an inline type modifier, maybe renamed: `type ChildProcess`, `type A as B`.
const INLINE_TYPE_NAME = verboseRegex`
  type \s+ [\w$]+
  (?: \s+ as \s+ [\w$]+ )?
`

// An import or re-export of types only, which never runs: R04, R05 and R08 ignore it, even as
// a file's only match (lib/diff/util/first-non-import-match.ts). A type alias
// (`export type Algo = …`) isn't one. An import over several lines is tested as its lines joined
// with spaces.
export const TYPE_ONLY_IMPORT = verboseRegex`
  ^ \s*
  (?:
    import \s+ type \b              # import type
    (?!                             # but not a value named type: import type from "y"
      \s* (?: , | from \b | = )
    )
    | export \s+ type \s*           # or export type, then braces or a star:
    (?: \{ | \* )                   #   export type { T } or export type * from
    | (?: import | export ) \s* \{  # or an import or re-export whose every name is a type:
    \s* ${INLINE_TYPE_NAME}         #   import { type A, type B as C } from "y"
    (?:
      \s* , \s* ${INLINE_TYPE_NAME}
    )*
    \s* (?: , \s* )? \}
  )
`

// The first line of an import or re-export whose braces close on a later line.
export const OPEN_BRACES_IMPORT = verboseRegex`
  ^ \s*
  (?: import | export ) \b
  [^{}]* \{                         # up to the opening brace
  [^}]* $                           # and no closing brace after it
`
