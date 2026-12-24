import { verboseRegex } from './verbose'

// R002: permission and login checks that the plain AUTH_PATTERNS list misses (S7-T39). Matched
// on removed lines first ("check removed"), then on added lines ("logic changed"), like the list.

// An object path before the property: names joined by `.` or `?.`, e.g. `user`, `req.user`,
//   `req.auth?.user`. Shared by both patterns below.
const OBJECT_PATH = verboseRegex`
  (?: [\w$]+ \?? \. )*   # names, each followed by . or ?.
`

export const AUTH_CHECK_PATTERNS: readonly RegExp[] = [
  // An `if` reading `isAdmin`, with or without `!` and optional chaining.
  //   Matches: `if (!user?.isAdmin)`, `if (req.user.isAdmin &&`
  //   Doesn't match: `const isAdmin = role === 'admin'`
  verboseRegex('i')`
    \b if \s* \( \s* !? \s*   # if ( and an optional !
    ${OBJECT_PATH}            # the object, such as user?. or req.user.
    isAdmin \b
  `,
  // A negated login check: an `if` testing that there's no session or no signed-in user.
  //   Matches: `if (!session?.user)`, `if (!req.session.userId)`, `if (!this.isLoggedIn())`
  //   Doesn't match: `if (!sessionId)`, `if (session)`
  verboseRegex('i')`
    \b if \s* \( \s* ! \s*    # if ( !
    ${OBJECT_PATH}            # an optional object, such as req. or this.
    (?: session | isAuthenticated | isLoggedIn | isSignedIn ) \b
  `,
  // A permission check that takes any or all of a list, which the whole-word `hasPermission`
  // in AUTH_PATTERNS misses.
  //   Matches: `user.hasAnyPermission([`, `hasAllPermissions(`
  //   Doesn't match: `hasPermission(`, `hasAnyRole(`
  verboseRegex('i')`
    \b has (?: Any | All ) Permissions? \s* \(
  `,
]

// R002 on removed lines only: throwing an unauthorized or forbidden error is a check, and so is
// taking it out; adding one isn't flagged, since a new check doesn't weaken anything.
//   Matches: `throw new UnauthorizedException(`, `throw new ForbiddenError(`
//   Doesn't match: `throw new NotFoundException(`, `new ForbiddenException(` without throw
export const REMOVED_AUTH_CHECK_PATTERNS: readonly RegExp[] = [
  verboseRegex`
    \b throw \s+ new \s+
    (?: Unauthorized | Forbidden ) (?: Exception | Error ) \b
  `,
]
