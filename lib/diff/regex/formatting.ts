import { verboseRegex } from './verbose'

// Formatting-only changes (Prettier or Biome) that review size (R008) doesn't count (S7-T26).

// RX-130: a trailing comma, in a line with its whitespace already removed. Prettier and Biome
// add or remove them, so they don't count as a change.
//   Matches: the `,` in `foo(a,b,)` and at the end of `a,`  Doesn't match: the `,` in `a,b`
//   (review-size.test.ts)
export const TRAILING_COMMA = verboseRegex('g')`
  ,
  (?=                  # followed by:
    [)\]}]             #   a closing bracket
    | $                #   or the end of the line
  )
`
