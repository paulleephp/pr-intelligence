import { verboseRegex } from './verbose'

// R09: writes to `window.location` whose value could run script (a `javascript:` URL).
// NOT_A_PROPERTY, LOCATION_OBJECT and UNSAFE_VALUE are shared by both patterns below.

// Lookbehind: the match can't start after a letter, digit, `_`, `.` or `$`, so
//   `parent.location` inside `foo.parent.location` isn't matched.
//   Matches: `parent.location.href = next;`
//   Doesn't match: `foo.parent.location = x;`  (rules.R09.test.ts)
const NOT_A_PROPERTY = verboseRegex`
  (?<!      # not preceded by
    [\w.$]  #   a letter, digit, underscore, dot or dollar sign
  )
`

// A global location object: `window`, `self` or `globalThis`,
//   optionally followed by the global object that owns `location`; or `document`, `top` or
//   `parent` on its own; then `.location`.
//   Matches: `window.location`, `window.parent.location`, `document.location`
//   Doesn't match: `this.location`, `router.location`  (rules.R09.test.ts)
const LOCATION_OBJECT = verboseRegex`
  (?:
    (?: window | self | globalThis )   # window.location, self.location, globalThis.location
    (?: \. (?: window | document | self | top | parent | globalThis ) )?
                                       #   or window.top.location, self.document.location, …
    | document                         # document.location
    | top                              # top.location
    | parent                           # parent.location
  )
  \.location
`

// Lookahead: what follows (after spaces) isn't a safe navigation target.
//   A safe target can't run script: one string literal that is the whole value and points to
//   a relative path or an http(s) URL, e.g. "/login", "./next", "?page=2",
//   "https://example.com". "//host", "javascript:…", a `${…}` placeholder and concatenation
//   aren't safe.
//   Matches before: ` nextUrl;`, ` "/x" + q;`  Doesn't match before: ` "/login";`
//   (rules.R09.test.ts)
const UNSAFE_VALUE = verboseRegex`
  (?!                       # not followed by a safe target:
    \s*
    ( ["'\`] )              # opening quote, captured as group 1
    (?:                     # how a safe URL starts:
      / (?!/)               #   / but not //
      | \.\.? /             #   ./ or ../
      | [?\#]               #   ? or #
      | https?://           #   http:// or https://
    )
    (?:                     # the rest of the string, characters that are
      (?! \$\{ )            #   not the start of a template placeholder ($ then {)
      [^"'\`\\\n]           #   and not a quote, backtick, backslash or newline
    )*
    \1                      # the same quote that opened it
    \s*                     # after it, only spaces, then
    (?: [;),] | // | $ )    #   ; or ) or , or a // comment or the end of the line
  )
`

// An assignment (not `==`) to a global location or its `.href`, or to
//   `location.href`, whose value isn't safe.
//   Matches: `window.location.href = params.get("next");`
//   Doesn't match: `window.location.href = "/login";`  (rules.R09.test.ts)
//   A bare `location = url` is BARE_LOCATION_WRITE.
const LOCATION_ASSIGNMENT = verboseRegex`
  ${NOT_A_PROPERTY}
  (?:
    ${LOCATION_OBJECT} (?: \.href )?   # window.location, or its .href
    | location\.href                   # or a bare location.href
  )
  \s* = (?!=)                          # assigned with =, not compared with ==
  ${UNSAFE_VALUE}
`

// A `location.assign(` or `location.replace(` call whose argument isn't safe.
//   Matches: `location.assign(url);`
//   Doesn't match: `window.location.assign("https://example.com");`
//   (rules.R09.test.ts)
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

// A bare `location = …` at the start of a statement, whose value isn't safe. It counts only when
//   the value comes from a source an attacker controls (S8-C10, navigation.ts), so the value is
//   captured. Not `==`, `x.location =`, `location.x =`, a key or `let location =`.
//   Matches: `location = target` (value `target`), and in `{ location = target }`
//   Doesn't match: `let location = getCity()`, `this.location = x`, `location = "/home"`
//   (rules.R09.test.ts)
export const BARE_LOCATION_WRITE = verboseRegex`
  (?<= ^ | [;{}] )               # at the start of the line, or after ; { or } (not quoted)
  \s*
  location \s* = (?!=)           # location, assigned with =, not compared with ==
  ${UNSAFE_VALUE}
  \s*
  (?<value> [^;}]+ )             # the value, up to a ; or } (captured)
`

// The global location's parts that come from the URL, bare or with a global prefix.
//   Matches: `location.search`, `window.location.hash`
//   Doesn't match: `store.location.search`, `location.pathname`  (rules.R09.test.ts)
const LOCATION_SOURCE = verboseRegex`
  ${NOT_A_PROPERTY}
  (?: ${LOCATION_OBJECT} | location )
  \. (?: hash | search | href ) \b
`

// A query parameter read from a new URLSearchParams.
//   Matches: `new URLSearchParams(location.search).get(`
//   Doesn't match: `new URLSearchParams(params).toString()`  (rules.R09.test.ts)
const URL_SEARCH_PARAMS_GET = verboseRegex`
  new \s+ URLSearchParams \s* \( .*? \)   # new URLSearchParams(…)
  \s* \. get \s* \(                      # then .get(
`

// The source patterns that need a regex; the plain ones are ATTACKER_SOURCES (constants).
export const ATTACKER_SOURCE_PATTERNS: readonly RegExp[] = [LOCATION_SOURCE, URL_SEARCH_PARAMS_GET]

// A value that is one identifier, with an optional ; or // comment after it.
//   Matches: `target` in `target;`  Doesn't match: `target.url`, `getTarget()`
export const BARE_IDENTIFIER = verboseRegex`
  ^ \s*
  (?<name> [A-Za-z_$] [\w$]* )   # the identifier, captured
  \s* (?: ; \s* )?               # an optional ; (one run of spaces each side, so no backtracking)
  (?: //.* )? $
`

// An identifier assigned a value, with an optional TypeScript type: what one step back looks for.
//   Matches: `target` (value `decodeURI(h)`) in `const target: string = decodeURI(h)`
//   Doesn't match: `target == x`, `obj.target = x`, `target => decodeURI(x)`
export const IDENTIFIER_ASSIGNMENT = verboseRegex('g')`
  (?<! [\w.$] )                  # the start of a name, not a property
  (?<name> [A-Za-z_$] [\w$]* )   # the identifier, captured
  \s* (?: : [^=:]+ )?            # an optional type; it stops at the next : so a long line
                                 #   is read once, not once per name
  = (?! [=>] )                   # assigned with =, not == or an arrow =>
  (?<value> .* )                 # the rest of the line (captured)
`
