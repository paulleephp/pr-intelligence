import { verboseRegex } from './verbose'

// R022: a JSON Web Token read without checking it (CWE-347): decoded rather than verified, the
// `none` algorithm accepted, or its expiry ignored.

// jsonwebtoken's decode(), which reads a token without checking its signature. Only counted in a
//   file whose patch shows no verify call (JWT_VERIFY_CALL), as code often decodes a token it
//   has verified, or is about to.
//   Matches: `jwt.decode(token)`, `jsonwebtoken.decode(token, { complete: true })`
//   Doesn't match: `jwtDecode(token)`, `base64.decode(s)`  (rules.R022.test.ts)
export const JWT_DECODE = verboseRegex`
  \b (?: jwt | jsonwebtoken ) \. decode \s* \(
`

// A call that verifies a token: jsonwebtoken's verify(), on the module or imported by name, or
//   jose's jwtVerify(). A verify() on another object, such as argon2.verify(hash, password),
//   isn't one.
//   Matches: `jwt.verify(token, key)`, `verify(token, key)`, `await jwtVerify(token, jwks)`
//   Doesn't match: `argon2.verify(hash, pw)`, `webhook.verify(body)`  (rules.R022.test.ts)
export const JWT_VERIFY_CALL = verboseRegex`
  (?:
    \b (?: jwt | jsonwebtoken ) \. verify   # on the module
    | (?<! [\w$.] ) verify                 # imported by name: not a method on another object
    | \b jwtVerify
  )
  \s* \(
`

// The `none` algorithm in an algorithms list, or as the algorithm: a token with no signature.
//   Matches: `algorithms: ['HS256', 'none']`, `algorithm: "none"`
//   Doesn't match: `algorithms: ['RS256']`  (rules.R022.test.ts)
const ALGORITHM_NONE = verboseRegex`
  \b algorithms? ['"]? \s* : \s*
  (?: \[ [^\]]* )?                # inside a list, or the value itself
  ['"] (?i: none ) ['"]
`

// `ignoreExpiration: true`: an expired token is still accepted.
//   Matches: `{ ignoreExpiration: true }`  Doesn't match: `ignoreExpiration: false`
//   (rules.R022.test.ts)
const IGNORE_EXPIRATION = verboseRegex`
  \b ignoreExpiration ['"]? \s* : \s* true \b
`

/** The patterns that count in any file; JWT_DECODE is added where the patch shows no verify. */
export const JWT_UNVERIFIED_PATTERNS: readonly RegExp[] = [ALGORITHM_NONE, IGNORE_EXPIRATION]
