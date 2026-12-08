import { verboseRegex } from './verbose'

// Pieces of the R015 location patterns in change-detection.ts. Each is exported as a string
// (`.source`) because the full patterns are still built with String.raw.

// RX-006, RX-007, RX-008: a global location object: an optional `window.`, `self.` or
//   `globalThis.`, then the global object that owns `location`, then `.location`.
//   Matches: `window.parent.location`, `document.location`
//   Doesn't match: `this.location`, `router.location`  (rules.R015.test.ts)
export const LOCATION_OBJECT = verboseRegex`
  (?:                                 # optional prefix:
    (?: window | self | globalThis )  #   a global object
    \.                                #   then a dot
  )?
  (?:                                 # the object that owns location
    window | document | self | top | parent | globalThis
  )
  \.location
`.source

// RX-009: lookbehind; the match can't start after a letter, digit, `_`, `.` or `$`, so
//   `parent.location` inside `foo.parent.location` isn't matched.
//   Matches: `parent.location.href = next;`
//   Doesn't match: `foo.parent.location = x;`  (rules.R015.test.ts)
export const NOT_A_PROPERTY = verboseRegex`
  (?<!      # not preceded by
    [\w.$]  #   a letter, digit, underscore, dot or dollar sign
  )
`.source

// RX-010: the opening quote of a string literal, captured (group 1) so CLOSING_QUOTE in
//   change-detection.ts can require the same one.
//   Matches: `"`, `'` or a backtick  Doesn't match: `(`  (rules.R015.test.ts)
export const QUOTE = verboseRegex`
  ( ["'\`] )  # double quote, single quote or backtick
`.source
