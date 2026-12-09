import { verboseRegex } from './verbose'

// RX-038: a JS/TS file extension: js, mjs, cjs, ts, mts, cts, jsx or tsx (any case).
//   Matches: `src/App.TSX`  Doesn't match: `src/a.ts.bak`  (rules.js-ts-scope.test.ts)
export const JS_TS_FILE_PATTERN = verboseRegex('i')`
  \.
  (?:
    [cm]? [jt]s     # js, mjs, cjs, ts, mts, cts
    | [jt]sx        # jsx, tsx
  )
  $                 # at the end of the name
`
