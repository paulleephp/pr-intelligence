import { verboseRegex } from './verbose'

// R015: writes to `window.location` whose value could run script (a `javascript:` URL).
// NOT_A_PROPERTY, LOCATION_OBJECT and UNSAFE_VALUE are shared by both patterns below.

// RX-009: lookbehind; the match can't start after a letter, digit, `_`, `.` or `$`, so
//   `parent.location` inside `foo.parent.location` isn't matched.
//   Matches: `parent.location.href = next;`
//   Doesn't match: `foo.parent.location = x;`  (rules.R015.test.ts)
const NOT_A_PROPERTY = verboseRegex`
  (?<!      # not preceded by
    [\w.$]  #   a letter, digit, underscore, dot or dollar sign
  )
`

// RX-006, RX-007, RX-008: a global location object: `window`, `self` or `globalThis`, each
//   optionally followed by the global object that owns `location`; or `document`, `top` or
//   `parent` on its own; then `.location`.
//   Matches: `window.location`, `window.parent.location`, `document.location`
//   Doesn't match: `this.location`, `router.location`  (rules.R015.test.ts)
const LOCATION_OBJECT = verboseRegex`
  (?:
    window                 # window.location
    (?: \. (?: window | document | self | top | parent | globalThis ) )?
                           #   or window.top.location, window.document.location, …
    | self                 # self.location
    (?: \. (?: window | document | self | top | parent | globalThis ) )?
                           #   or self.parent.location, …
    | globalThis           # globalThis.location
    (?: \. (?: window | document | self | top | parent | globalThis ) )?
                           #   or globalThis.window.location, …
    | document             # document.location
    | top                  # top.location
    | parent               # parent.location
  )
  \.location
`

// RX-010 to RX-016: lookahead; what follows (after spaces) isn't a safe navigation target.
//   A safe target can't run script: one string literal that is the whole value and points to
//   a relative path or an http(s) URL, e.g. "/login", "./next", "?page=2",
//   "https://example.com". "//host", "javascript:…", a `${…}` placeholder and concatenation
//   aren't safe.
//   Matches before: ` nextUrl;`, ` "/x" + q;`  Doesn't match before: ` "/login";`
//   (rules.R015.test.ts)
const UNSAFE_VALUE = verboseRegex`
  (?!                       # not followed by a safe target:
    \s*
    ( ["'\`] )              # RX-010: opening quote, captured as group 1
    (?:                     # RX-011: how a safe URL starts:
      / (?!/)               #   / but not //
      | \.\.? /             #   ./ or ../
      | [?\#]               #   ? or #
      | https?://           #   http:// or https://
    )
    (?:                     # RX-012: the rest of the string, characters that are
      (?! \$\{ )            #   not the start of a placeholder
      [^"'\x60\\\n]         #   and not a quote, backtick, backslash or newline
    )*
    \1                      # RX-013: the same quote that opened it
    \s*                     # RX-014: after it, only spaces, then
    (?: [;),] | // | $ )    #   ; or ) or , or a // comment or the end of the line
  )                         # (RX-015: the whole safe target; RX-016: this lookahead)
`

// RX-017: an assignment (not `==`) to a global location or its `.href`, or to
//   `location.href`, whose value isn't safe.
//   Matches: `window.location.href = params.get("next");`
//   Doesn't match: `window.location.href = "/login";`  (rules.R015.test.ts)
//   See KNOWN-LIMITATIONS: a bare `location = url` isn't flagged.
const LOCATION_ASSIGNMENT = verboseRegex`
  ${NOT_A_PROPERTY}
  (?:
    ${LOCATION_OBJECT} (?: \.href )?   # window.location, or its .href
    | location\.href                   # or a bare location.href
  )
  \s* = (?!=)                          # assigned with =, not compared with ==
  ${UNSAFE_VALUE}
`

// RX-018: a `location.assign(` or `location.replace(` call whose argument isn't safe.
//   Matches: `location.assign(url);`
//   Doesn't match: `window.location.assign("https://example.com");`
//   (rules.R015.test.ts)
const LOCATION_NAVIGATE_CALL = verboseRegex`
  ${NOT_A_PROPERTY}
  (?:
    ${LOCATION_OBJECT}           # window.location, document.location, …
    | location                   # or a bare location
  )
  \. (?: assign | replace )      # .assign or .replace
  \s* \(                         # the call's opening parenthesis
  ${UNSAFE_VALUE}
`

export const UNSAFE_NAVIGATION_PATTERNS: readonly RegExp[] = [
  LOCATION_ASSIGNMENT,
  LOCATION_NAVIGATE_CALL,
]
