import { QUOTE } from './common'
import { verboseRegex } from './verbose'

// A line that only brings a module in. R012, R013 and R016 report the line that uses it
// instead, when the file has one (lib/diff/util/first-use.ts).
export const IMPORT_LINE = verboseRegex`
  ^ \s*
  (?:
    import \b                      # an import statement
    (?!                            # but not a dynamic import( call
      \s* \(
    )
    | export \b .* \b from \s*     # a re-export from a module
    ${QUOTE}
    | (?: const | let | var ) \b   # or a declaration
    [^=]* = \s*                    #   whose whole value is
    require \s* \( [^)]* \)        #   one require(…) call
    \s* ;? \s* $
  )
`
