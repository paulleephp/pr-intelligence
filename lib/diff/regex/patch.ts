import { verboseRegex } from './verbose'

// Lines of a unified diff (parse-patch.ts). A literal space is written \x20.

// RX-064: a hunk header; captures the start line in the new file.
//   Matches: `@@ -10,7 +10,8 @@` (captures `10`)
//   Doesn't match: `@@@ x` (no test)  (parse-patch.test.ts)
export const NEW_FILE_START = verboseRegex`
  ^ @@ \x20
  - \d+ (?: , \d+ )?    # old file: -start, then an optional ,count
  \x20
  \+ ( \d+ )            # new file: +start, captured
`

// RX-065: a `--- a/…`, `+++ b/…` or `/dev/null` file header line.
//   Matches: `+++ b/src/index.ts`  (parse-patch.test.ts)  Doesn't match: `+++ counter` (no test)
export const FILE_HEADER = verboseRegex`
  ^ ( --- | \+\+\+ )         # old or new file marker
  \x20
  ( a/ | b/ | /dev/null )    # an a/ or b/ path, or /dev/null
`
