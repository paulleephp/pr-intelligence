import { verboseRegex } from './verbose'

// R021: TLS certificate checks turned off, so any server, a man in the middle included, is
// trusted (CWE-295). Only a literal off: `rejectUnauthorized: !isProd` isn't matched.

// `rejectUnauthorized: false` (Node's tls and https options, and most HTTP clients).
//   Matches: `{ rejectUnauthorized: false }`, `rejectUnauthorized = false`
//   Doesn't match: `rejectUnauthorized: true`, `rejectUnauthorized: !isDev`  (rules.R021.test.ts)
const REJECT_UNAUTHORIZED_OFF = verboseRegex`
  \b rejectUnauthorized \b
  ['"]? \s* [:=] \s*        # a key or an assignment, the key maybe quoted
  false \b
`

// NODE_TLS_REJECT_UNAUTHORIZED set to 0, which turns the checks off for the whole process.
//   Matches: `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'`, `NODE_TLS_REJECT_UNAUTHORIZED: "0"`
//   Doesn't match: `NODE_TLS_REJECT_UNAUTHORIZED = '1'`, `=== '0'`  (rules.R021.test.ts)
const NODE_TLS_OFF = verboseRegex`
  \b NODE_TLS_REJECT_UNAUTHORIZED \b
  ['"\]]* \s*               # the end of a quoted or bracketed key
  (?: : | =(?!=) ) \s*      # a key or an assignment, not a comparison
  ['"]? 0 (?!\d) ['"]?      # 0, quoted or not, and not 01
`

// `strictSSL: false` (the request library, npm's config).
//   Matches: `{ strictSSL: false }`  Doesn't match: `strictSSL: true`  (rules.R021.test.ts)
const STRICT_SSL_OFF = verboseRegex`
  \b strictSSL \b
  ['"]? \s* [:=] \s*
  false \b
`

// `insecure: true` in the options of an Agent on the same line.
//   Matches: `new https.Agent({ insecure: true })`
//   Doesn't match: `{ insecure: true }` with no Agent on the line  (rules.R021.test.ts)
const INSECURE_AGENT = verboseRegex`
  \b Agent \s* \( \s* \{    # an Agent's options object
  [^}]*                     # in the same braces
  \b insecure \s* : \s* true \b
`

export const TLS_CHECK_OFF_PATTERNS: readonly RegExp[] = [
  REJECT_UNAUTHORIZED_OFF,
  NODE_TLS_OFF,
  STRICT_SSL_OFF,
  INSECURE_AGENT,
]
