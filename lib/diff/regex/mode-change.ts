import { verboseRegex } from './verbose'

// RX-039: a `bin`, `scripts`, `.husky` or `.githooks` folder at the start of the path or after a
//   `/` (any case).
//   Matches: `packages/cli/bin/run`  Doesn't match: `scripts-old/run`  (rules.R018.test.ts)
export const RUNNABLE_FOLDER_PATTERN = verboseRegex('i')`
  (?: ^ | / )                                # start of the path, or after a /
  (?: bin | scripts | \.husky | \.githooks )  # one of the folders
  /
`
