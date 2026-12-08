import { verboseRegex } from './verbose'

// Pieces of the R015 location patterns in change-detection.ts. Each is exported as a string
// (`.source`) because the full patterns are still built with String.raw.

// An optional `window.`, `self.` or `globalThis.` before the location owner.
//   Matches: `window.` in `window.top.location`  Doesn't match: `router.` in `router.location`
//   (rules.R015.test.ts)
export const GLOBAL_PREFIX = verboseRegex`
  (?:                                 # optional:
    (?: window | self | globalThis )  #   a global object
    \.                                #   then a dot
  )?
`.source

// The global object that owns `location`.
//   Matches: `document`  Doesn't match: `router`  (rules.R015.test.ts)
export const LOCATION_OWNER = verboseRegex`
  (?: window | document | self | top | parent | globalThis )
`.source

// A global location object: GLOBAL_PREFIX, LOCATION_OWNER, then `.location`.
//   Matches: `window.parent.location`  Doesn't match: `this.location`  (rules.R015.test.ts)
export const LOCATION_OBJECT = verboseRegex`
  ${GLOBAL_PREFIX}   # optional window., self. or globalThis.
  ${LOCATION_OWNER}  # the object that owns location
  \.location
`.source

// Lookbehind: the match can't start after a letter, digit, `_`, `.` or `$`, so
//   `parent.location` inside `foo.parent.location` isn't matched.
//   Matches: `parent.location.href = next;`
//   Doesn't match: `foo.parent.location = x;`  (rules.R015.test.ts)
export const NOT_A_PROPERTY = verboseRegex`
  (?<!      # not preceded by
    [\w.$]  #   a letter, digit, underscore, dot or dollar sign
  )
`.source

// The opening quote of a string literal, captured (group 1) so CLOSING_QUOTE in
//   change-detection.ts can require the same one.
//   Matches: `"`, `'` or a backtick  Doesn't match: `(`  (rules.R015.test.ts)
export const QUOTE = verboseRegex`
  ( ["'\`] )  # double quote, single quote or backtick
`.source
