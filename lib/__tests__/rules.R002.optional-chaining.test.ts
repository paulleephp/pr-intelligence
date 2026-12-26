/**
 * R002 gaps closed in S7-T39 (#185): AUTH_CHECK_PATTERNS (lib/diff/regex/auth-check.ts) catch
 * `isAdmin` checks through any object path, `?.` included, and negated login checks. The first
 * matching line wins, across the AUTH_PATTERNS list and these regexes.
 */
import { describe, expect, it } from 'vitest'
import { authCheck, authChecks, codeRuleIds } from './fixtures/rules'

describe('R002 - isAdmin and login checks (S7-T39)', () => {
  it.each([
    ['-  if (!user?.isAdmin) {', 'if (!user?.isAdmin'],
    ['-if (req.user.isAdmin && req.user.active) {', 'if (req.user.isAdmin'],
    ['-if (!req.auth?.user?.isAdmin) return', 'if (!req.auth?.user?.isAdmin'],
    ['-if (!session?.user) {', 'if (!session'],
    ['-if (!req.session.userId) return', 'if (!req.session'],
    ['-if (!this.isLoggedIn()) {', 'if (!this.isLoggedIn'],
    ['-if (!isAuthenticated) redirect("/login")', 'if (!isAuthenticated'],
    ['-if ( ! ctx.isSignedIn ) {', 'if ( ! ctx.isSignedIn'],
  ])('flags removed line %s as "check removed", quoting %j', (patch, quoted) => {
    const finding = authCheck(patch)

    expect(finding).toMatchObject({ ruleId: 'R002', severity: 'high' })
    expect(finding?.message).toBe(
      `Authentication/authorization check removed in src/a.ts: "${quoted}"`,
    )
    expect(finding?.evidence).toBe(patch.slice(1).trim())
  })

  it.each([
    ['if (!user?.isAdmin) {', 'if (!user?.isAdmin'],
    ['if (!SESSION?.USER) {', 'if (!SESSION'],
    ['if (USER.ISADMIN) {', 'if (USER.ISADMIN'],
  ])('flags %s edited in place as "logic changed", quoting %j', (line, quoted) => {
    expect(authCheck(`-${line} // old\n+${line}`)?.message).toBe(
      `Authentication/authorization logic changed in src/a.ts: "${quoted}"`,
    )
  })

  it.each([
    '-if (!sessionId) {',
    '-if (session) {',
    '-if (!sessions.length) {',
    '-const isAdmin = role === "admin"',
    '-return user?.isAdmin',
    '-if (isAdminPanelOpen) {',
    '-if (!user.isAdministrator) {',
    '-if (session && !isLoggedIn) {',
  ])("doesn't flag %s", (patch) => {
    expect(codeRuleIds(patch)).not.toContain('R002')
  })

  it('reports a line from each list or regex, in line order', () => {
    const findings = authChecks(
      "-if (!session?.user) {\n-if (user.hasPermission('x')) {\n-if (user.isAdmin) {",
    )

    expect(findings.map((f) => f.evidence)).toEqual([
      'if (!session?.user) {',
      "if (user.hasPermission('x')) {",
      'if (user.isAdmin) {',
    ])
  })

  it('reports a removed check, and nothing for a different one added', () => {
    const findings = authChecks('-if (!this.isLoggedIn()) {\n+if (user.isAdmin) {')

    expect(findings.map((f) => [f.change, f.evidence])).toEqual([
      ['removed', 'if (!this.isLoggedIn()) {'],
    ])
  })
})
