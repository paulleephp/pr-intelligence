import { QUOTE } from './common'
import { verboseRegex } from './verbose'

// A line that only brings a module in, or a line of an import spread over several lines.
// R012, R013 and R016 report the line that uses it instead, when the file has one
// (lib/diff/util/first-use.ts).
export const IMPORT_LINE = verboseRegex`
  ^ \s*
  (?:
    import \b                      # an import statement
    (?!                            # but not a dynamic import( call
      \s* \(
    )
    | export \b .* \b from \s*     # a re-export from a module
    ${QUOTE}
    | \} \s* from \s*             # the last line of an import over several lines
    ${QUOTE}
    | (?: type \s+ )?              # a line inside its braces: one name, maybe a type
    \w+
    (?: \s+ as \s+ \w+ )?        #   maybe renamed
    \s* (?: , \s* )? $            #   and a comma, and nothing else
    | (?: const | let | var ) \b   # or a declaration
    [^=]* = \s*                    #   whose whole value is
    require \s* \( [^)]* \)        #   one require(…) call
    \s* ;? \s* $
  )
`
