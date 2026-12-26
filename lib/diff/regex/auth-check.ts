import { verboseRegex } from './verbose'

// R002: permission and login checks that the plain AUTH_PATTERNS list misses (S7-T39). Matched
// on removed lines first ("check removed"), then on added lines ("logic changed"), like the list.

// An object path before the property: names joined by `.` or `?.`, e.g. `user`, `req.user`,
//   `req.auth?.user`. Shared by both patterns below.
const OBJECT_PATH = verboseRegex`
  (?: [\w$]+ \?? \. )*   # names, each followed by . or ?.
`

// The verbs after `can` and `isAbleTo` that ask about access; general ones such as Read, Write,
//   Execute or Perform are left out, as `canRead(stream)` or `canExecute(command)` aren't auth.
const ACCESS_VERB = verboseRegex`
  (?: Access | View | Edit | Update | Create | Delete | Remove | Manage | Modify
    | Administer | Activate | Publish | Approve )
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
  // A call to a permission, role or access check, by the names JS/TS code and its auth
  // libraries use: CASL (`ability.can`, `throwUnlessCan`), Casbin (`enforcer.enforce`), Oso
  // (`oso.authorize`), AccessControl (`ac.can(role)`), node-acl (`isAllowed`), and hand-written
  // helpers.
  // Case-sensitive, so the camelCase word breaks tell `canEdit(` from `canvas(`.
  //   Matches: `user.hasAnyPermission([`, `isAllowedAccess(`, `isAbleToAccess(`, `canAccess(`,
  //     `checkPermissions(`, `requireAdmin(`, `authorize(`, `oso.authorize(`, `ability.can(`,
  //     `enforcer.enforce(`
  //   Doesn't match: `canvas(`, `canExecute(`, `isAbleToScroll(`, `isPermittedFileType(`,
  //     `validateScope(`, `ensureOwner(`, `schema.enforce(`, `jwtClient.authorize(`
  verboseRegex`
    (?:
      \b (?:
        has (?: Any | All | Some )?                       # has, hasAny, hasAll, hasSome
          (?: Permission | Role | Access | Scope | Authority | Privilege | Claim ) s?
      | isAllowed (?: To \w* | Access )?                # isAllowed, isAllowedToEdit
      | is (?: Authorized | Authorised ) \w*            # isAuthorized, isAuthorizedUser
      | is (?: Permitted | Granted )                     # the whole word only
      | (?: can | isAbleTo ) ${ACCESS_VERB} \w*         # canAccess, canEditPost, isAbleToView
      | (?: check | require | ensure | assert | verify ) (?: User )?
          (?: Permission | Role | Access | Scope | Authorization | Authorisation
            | Privilege | Claim ) s?                      # checkPermission, requireRoles
      | (?: require | ensure | assert )
          (?: Auth | Authenticated | Authorized | LoggedIn | SignedIn | Login
            | Admin )                                     # requireAuth, ensureLoggedIn
      | userCan | throwUnlessCan
      )
    | (?<! [\w$.] ) authori[sz]e                         # authorize( but not x.authorize(
    | \. (?: can | cannot )                              # ability.can, ability.cannot
    | \b [\w$]* [Ee]nforcer \. enforce                  # enforcer.enforce, this.enforcer…
    | (?<! [\w$] ) oso \?? \. authorize               # oso.authorize, this.oso?.authorize
    )
    \s* \(
  `,
  // A route decorator that guards a handler; removing it changes who can call the route. Only at
  // the start of a line, so a string or comment quoting one isn't a decorator (S7.2-T24).
  //   Matches: `@UseGuards(AuthGuard)`, `  @Roles('admin')`, `@Authorize(`
  //   Doesn't match: `@Injectable()`, `@Get(':id')`, `@Public()`, `'@Roles()'`, `// @Roles()`
  verboseRegex`
    ^ \s*     # the start of the line, after any indent
    @ (?: UseGuards | Roles | Authorize | Authorized | RequirePermissions? | RequireRoles?
        | Permissions | HasPermissions? | CheckPolicies | CheckAbilities ) \s* \(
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

// R002 on added lines only: a decorator that opens a route to everyone, so adding one is flagged
// although it adds no check (S7.2-T15); removing one closes the route, which isn't flagged. Only
// at the start of a line, so a string or comment quoting one isn't a decorator (S7.2-T24).
//   Matches: `@Public()`, `  @AllowAnonymous()`, `@SkipAuth()`
//   Doesn't match: `@Get(':id')`, JSDoc `@public`, `'@Public()'`, `// @Public()`
export const OPEN_ROUTE_PATTERNS: readonly RegExp[] = [
  verboseRegex`
    ^ \s*     # the start of the line, after any indent
    @ (?: Public | AllowAnonymous | SkipAuth ) \s* \(
  `,
]
