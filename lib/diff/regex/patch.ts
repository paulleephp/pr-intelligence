import { verboseRegex } from './verbose'

// Lines of a unified diff (parse-patch.ts). A literal space is written \x20.

// A hunk header.
//   Matches: `@@ -10,7 +10,8 @@` (captures `10`)
//   Doesn't match: `@@@ x`
export const NEW_FILE_START = verboseRegex`
  ^ @@                  # @@ at the start of the line
  \x20                  # a space
  - \d+ (?: , \d+ )?    # old file: -start, then an optional ,count
  \x20                  # a space
  \+ ( \d+ )            # new file: +start, captured
`

// The old file's start in a hunk header, for the line numbers of removed lines.
//   Matches: `@@ -10,7 +10,8 @@` (captures `10`)
//   Doesn't match: `@@@ x`
export const OLD_FILE_START = verboseRegex`
  ^ @@ \x20                # @@ and a space at the start of the line
  - ( \d+ )                # old file: -start, captured
`

// Matches: `+++ b/src/index.ts`  Doesn't match: `+++ counter`
export const FILE_HEADER = verboseRegex`
  ^ ( --- | \+\+\+ )         # old or new file marker
  \x20                       # a space
  ( a/ | b/ | /dev/null )    # an a/ or b/ path, or /dev/null
`

// A hunk header's line numbers, without the source line GitHub adds after them as context
// ("Ask Claude" sends only the numbers, S7-T1).
//   Matches: `@@ -10,7 +10,8 @@` in `@@ -10,7 +10,8 @@ const KEY = 'x'`
//   Doesn't match: `@@@ x`
export const HUNK_RANGE = verboseRegex`
  ^ @@ \x20                 # @@ and a space at the start of the line
  - \d+ (?: , \d+ )? \x20   # old file: -start, an optional ,count, a space
  \+ \d+ (?: , \d+ )? \x20  # new file: +start, an optional ,count, a space
  @@                        # the closing @@
`
