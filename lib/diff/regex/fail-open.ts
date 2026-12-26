import { verboseRegex } from './verbose'

// R024: a catch that lets a request through when an auth check throws (CWE-636): it returns
// true, calls next(), or is empty, so the error is swallowed and the code goes on. Counted only
// in a file whose patch has an auth check (fail-open.ts).

// What the catch does instead of failing: return true, call next() (Express), or nothing.
//   Matches: `return true;`, `next()`, `return next();`
const FAIL_OPEN_BODY = verboseRegex`
  (?:
    return \s+ true
    | (?: return \s+ )? next \s* \( \s* \)   # next(), not next(err)
  )
  \s* ;?
`

// A whole catch on one line, empty or failing open.
//   Matches: `} catch (e) { return true }`, `catch { next() }`, `} catch {}`
//   Doesn't match: `} catch (e) { return false }`, `catch (e) { next(e) }`  (rules.R024.test.ts)
export const CATCH_FAIL_OPEN_LINE = verboseRegex`
  \b catch \s*
  (?: \( [^)]* \) \s* )?          # the error's name, if any
  \{ \s* (?: ${FAIL_OPEN_BODY} \s* )? \}
`

// A promise's .catch() whose handler returns true, calls next() or does nothing.
//   Matches: `.catch(() => true)`, `.catch((err) => next())`, `.catch(() => {})`
//   Doesn't match: `.catch((err) => next(err))`, `.catch(() => false)`  (rules.R024.test.ts)
export const PROMISE_CATCH_FAIL_OPEN = verboseRegex`
  \. catch \s* \( \s*
  (?: \( [^)]* \) | [\w$]+ ) \s* => \s*  # the handler's parameters, then =>
  (?:
    true
    | next \s* \( \s* \)
    | \{ \s* (?: ${FAIL_OPEN_BODY} \s* )? \}
  )
  \s* \)
`

// A catch that opens on this line and goes on below it.
//   Matches: `} catch (err) {`, `catch {`  Doesn't match: `} catch (err) { log(err) }`
export const CATCH_OPEN = verboseRegex`
  \b catch \s*
  (?: \( [^)]* \) \s* )?
  \{ \s* $
`

// The first line of that catch's body, when it fails open.
//   Matches: `return true;`, `next();`  Doesn't match: `next(err);`, `throw err;`
export const FAIL_OPEN_LINE = verboseRegex`
  ^ \s* ${FAIL_OPEN_BODY} \s* $
`

// A body that ends at once: the closing brace, so the catch is empty.
//   Matches: `}`  Doesn't match: `} finally {`
export const CATCH_CLOSE = verboseRegex`
  ^ \s* \} \s* $
`

// A line with nothing to run: blank, or a `//` comment, such as `// ignore`.
export const NO_CODE_LINE = verboseRegex`
  ^ \s* (?: // .* )? $
`

// A JWT verify call, which opens R024's gate as an auth check does (the user, 2026-12-26):
//   jsonwebtoken's verify() on the module or imported by name, or jose's jwtVerify(). The same
//   as R022's JWT_VERIFY_CALL (regex/jwt.ts, #265); one goes once both are merged.
//   Matches: `jwt.verify(token, key)`, `verify(token, key)`, `await jwtVerify(token, jwks)`
//   Doesn't match: `argon2.verify(hash, pw)`, `webhook.verify(body)`  (rules.R024.test.ts)
export const JWT_VERIFY_GATE = verboseRegex`
  (?:
    \b (?: jwt | jsonwebtoken ) \. verify   # on the module
    | (?<! [\w$.] ) verify                 # imported by name: not a method on another object
    | \b jwtVerify
  )
  \s* \(
`
