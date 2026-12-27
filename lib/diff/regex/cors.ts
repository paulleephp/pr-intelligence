import { verboseRegex } from './verbose'

// R025: CORS that lets any site read responses sent with the user's cookies (CWE-942): any
// origin allowed together with credentials, or the request's own Origin echoed back.

// Any origin allowed: `origin: '*'` or `origin: true` (the cors package reflects the caller's
//   origin for true).
//   Matches: `origin: '*'`, `origin: true`  Doesn't match: `origin: 'https://app.example.com'`
//   (rules.R025.test.ts)
export const ANY_ORIGIN = verboseRegex`
  \b origin ['"]? \s* : \s*
  (?: (['"]) \* \1 | true \b )
`

// Credentials allowed: `credentials: true`.
//   Matches: `credentials: true`  Doesn't match: `credentials: false`, `credentials: 'include'`
export const CREDENTIALS_ON = verboseRegex`
  \b credentials ['"]? \s* : \s* true \b
`

// The start of a cors() call with its options written in place, which may run over the lines
//   below. Options passed in a variable aren't read.
//   Matches: `app.use(cors({`, `cors({ origin: '*' })`
//   Doesn't match: `app.use(cors(corsOptions))`  (rules.R025.test.ts)
export const CORS_CALL = verboseRegex`
  \b cors \s* \( \s* \{
`

// The end of a call's options on a line: `})` or `}),`.
export const OPTIONS_END = verboseRegex`
  \} \s* \)
`

// The Origin header checked against a list on the same line, so only allowed origins are echoed.
//   Matches: `allowed.includes(req.headers.origin) ? req.headers.origin : ''`,
//     `ALLOWED.has(origin)`  (rules.R025.test.ts)
export const ORIGIN_CHECKED = verboseRegex`
  \. (?: includes | has | indexOf | test ) \s* \(
`

// Access-Control-Allow-Origin set from the request's Origin header, which allows every site.
//   Matches: `res.setHeader('Access-Control-Allow-Origin', req.headers.origin)`,
//     `headers.set('Access-Control-Allow-Origin', request.headers.get('origin'))`,
//     `'Access-Control-Allow-Origin': req.header('Origin')`
//   Doesn't match: `res.setHeader('Access-Control-Allow-Origin', config.appUrl)`
//   (rules.R025.test.ts)
export const REFLECTED_ORIGIN = verboseRegex('i')`
  Access-Control-Allow-Origin ['"] \s* [,:] \s*
  [^;]*?                                    # then, in the same statement, the request's
  (?:                                       #   Origin header:
    headers? (?: \?? \. | \[ ['"] ) origin \b    # headers.origin or headers['origin']
    | (?: \. get | \b header ) \s* \( \s* ['"] origin ['"]  # .get('origin') or header('Origin')
  )
`
