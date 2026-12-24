/**
 * R002 in S7.2-T14 (lib/diff/regex/auth-check.ts, AUTH_CHECK_PATTERNS): a call to a permission,
 * role or access check, and a route decorator that guards a handler or opens it to everyone.
 * Both regexes are case-sensitive and need a call `(`. Removed lines give "check removed",
 * added lines "logic changed".
 */
import { describe, expect, it } from 'vitest'
import { code, codeRuleIds } from './fixtures/rules'

const message = (kind: 'check removed' | 'logic changed', quoted: string) =>
  `Authentication/authorization ${kind} in src/a.ts: "${quoted}"`

describe('R002 - permission, role and access calls (S7.2-T14)', () => {
  it.each([
    ["if (!user.hasAnyPermission(['read'])) {", 'hasAnyPermission('],
    ['if (!hasAllPermissions(perms)) return', 'hasAllPermissions('],
    ['if (!user.hasSomeRoles(roles)) {', 'hasSomeRoles('],
    ["if (!user.hasAnyRole(['admin'])) {", 'hasAnyRole('],
    ['if (!token.hasScope("orders:write")) {', 'hasScope('],
    ['if (!jwt.hasClaims (required)) {', 'hasClaims ('],
    ['if (!acl.isAllowed(user, "doc", "edit")) {', 'isAllowed('],
    ['if (!isAllowedToEdit(doc)) {', 'isAllowedToEdit('],
    ['if (!isAllowedAccess(user)) {', 'isAllowedAccess('],
    ['if (!isAuthorisedFor(user, doc)) {', 'isAuthorisedFor('],
    ['if (!isPermitted(user)) {', 'isPermitted('],
    ['if (!isAbleToAccess(doc)) {', 'isAbleToAccess('],
    ['if (!canEditPost(user, post)) {', 'canEditPost('],
    ['if (!canAccess(user)) {', 'canAccess('],
    ['await checkPermissions(req, ["x"])', 'checkPermissions('],
    ['await verifyUserRole(user, "admin")', 'verifyUserRole('],
    ['requireAdmin(req)', 'requireAdmin('],
    ['ensureLoggedIn(req, res)', 'ensureLoggedIn('],
    ['if (!userCan(user, "x")) {', 'userCan('],
    ['ForbiddenError.from(ability).throwUnlessCan("read", post)', 'throwUnlessCan('],
    ['await authorize(user, "read", doc)', 'authorize('],
    ['await oso.authorize(user, "read", doc)', 'oso.authorize('],
    ['await this.oso.authorize(user, "read", doc)', 'oso.authorize('],
    ['await ctx.oso?.authorize(user, "read", doc)', 'oso?.authorize('],
    ['if (ability.can("update", post)) {', '.can('],
    ['if (ability.cannot("delete", post)) {', '.cannot('],
    ['if (!(await enforcer.enforce(sub, obj, act))) {', 'enforcer.enforce('],
    ['if (!(await this.enforcer.enforce(sub, obj, act))) {', 'enforcer.enforce('],
    ['if (!(await casbinEnforcer.enforce(sub, obj, act))) {', 'casbinEnforcer.enforce('],
    ['if (!isGranted(user, "edit")) {', 'isGranted('],
  ])('flags %s, quoting %j', (line, quoted) => {
    const removed = code(`-  ${line}`).authPatterns

    expect(removed).toMatchObject({ ruleId: 'R002', severity: 'high', evidence: line })
    expect(removed?.message).toBe(message('check removed', quoted))
    expect(code(`+  ${line}`).authPatterns?.message).toBe(message('logic changed', quoted))
  })

  it.each([
    '-  canvas(ctx)',
    '-  if (canScroll(el)) {',
    '-  if (!isAllowedFileType(file)) {',
    '-  const n = scan(input)',
    '-  if (canEdit) {',
    '-  if (!isAbleToAccess) {',
    '-  const ability = defineAbility((can) => can("read", "Post"))',
    '-  if (!user.HASANYPERMISSION(list)) {',
    '-  if (!CANACCESS(user)) {',
    '-  ensureDir(path)',
    '-  if (!checkInput(value)) {',
    '-  if (!canExecute(job)) {',
    '-  if (!canRead(file)) {',
    '-  if (isAbleToScroll(el)) {',
    '-  if (!isGrantedLocation(geo)) {',
    '-  if (!isPermittedFileType(file)) {',
    '-  validateScope(node)',
    '-  ensureOwner(file)',
    '-  schema.enforce(x)',
    '-  await jwtClient.authorize()',
    '-  await virtuoso.authorize(user)',
    '-  await myOso.authorize(user)',
    '-  if (!user.hasPermissionsCache) {',
    '-  if (user.isAdminPanelOpen) {',
  ])("doesn't flag %s", (patch) => {
    expect(codeRuleIds(patch)).not.toContain('R002')
  })
})

describe('R002 - guard decorators (S7.2-T14)', () => {
  it.each([
    ['@UseGuards(AuthGuard("jwt"))', '@UseGuards('],
    ["@Roles('admin')", '@Roles('],
    ['@Authorize()', '@Authorize('],
    ["@RequirePermissions('orders:export')", '@RequirePermissions('],
    ["@RequireRole('owner')", '@RequireRole('],
    ['@Permissions ("x")', '@Permissions ('],
    ['@CheckPolicies(new ReadPostPolicy())', '@CheckPolicies('],
    ['@CheckAbilities({ action: "read", subject: "Post" })', '@CheckAbilities('],
  ])('flags removed %s as "check removed", quoting %j', (line, quoted) => {
    expect(code(`-  ${line}`).authPatterns?.message).toBe(message('check removed', quoted))
  })

  it.each([
    ['@Public()', '@Public('],
    ['@AllowAnonymous()', '@AllowAnonymous('],
    ['@SkipAuth()', '@SkipAuth('],
  ])('flags added %s, which opens a route, as "logic changed"', (line, quoted) => {
    expect(code(`+  ${line}`).authPatterns?.message).toBe(message('logic changed', quoted))
  })

  it.each([
    '-@Injectable()',
    "-@Get(':id')",
    '-@Controller("orders")',
    '-@PublicApi()',
    '-@public()',
    '-  // @UseGuards was here',
  ])("doesn't flag %s", (patch) => {
    expect(codeRuleIds(patch)).not.toContain('R002')
  })

  it('treats a removed guard moved to another line as moved, not removed', () => {
    const finding = code('-@UseGuards(AuthGuard)\n+  @UseGuards(AuthGuard)').authPatterns

    expect(finding?.message).toContain('logic changed')
  })
})
