/**
 * R002 gaps closed in S7-T39 (#185): AUTH_CHECK_PATTERNS (lib/diff/regex/auth-check.ts) catch
 * `isAdmin` checks through any object path, `?.` included, and negated login checks. The first
 * matching line wins, across the AUTH_PATTERNS list and these regexes.
 */
import { describe, expect, it } from 'vitest'
import { code, codeRuleIds } from './fixtures/rules'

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
    const finding = code(patch).authPatterns

    expect(finding).toMatchObject({ ruleId: 'R002', severity: 'high' })
    expect(finding?.message).toBe(
      `Authentication/authorization check removed in src/a.ts: "${quoted}"`,
    )
    expect(finding?.evidence).toBe(patch.slice(1).trim())
  })

  it.each([
    ['+if (!user?.isAdmin) {', 'if (!user?.isAdmin'],
    ['+if (!SESSION?.USER) {', 'if (!SESSION'],
    ['+if (USER.ISADMIN) {', 'if (user.isAdmin'],
  ])('flags added line %s as "logic changed", quoting %j', (patch, quoted) => {
    expect(code(patch).authPatterns?.message).toBe(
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

  it('uses the first matching line, whichever list or regex matches it', () => {
    const finding = code(
      "+if (!session?.user) {\n+if (user.hasPermission('x')) {\n+if (user.isAdmin) {",
    ).authPatterns

    expect(finding?.evidence).toBe('if (!session?.user) {')
  })

  it('still prefers a removed check over an added one', () => {
    const finding = code('-if (!this.isLoggedIn()) {\n+if (user.isAdmin) {').authPatterns

    expect(finding?.message).toContain('check removed')
    expect(finding?.evidence).toBe('if (!this.isLoggedIn()) {')
  })
})
