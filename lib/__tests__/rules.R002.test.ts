/** R002 - authentication check removed or changed (lib/diff/code.ts, AUTH_PATTERNS). */
import { describe, expect, it } from 'vitest'
import { authCheck, authChecks, codeRuleIds } from './fixtures/rules'

describe('R002 - authentication check changes', () => {
  it.each([
    "  if (!user.hasPermission('admin')) return res.status(403);",
    '  if (user.isAdmin) {',
    "  const ok = await acl.hasPermission(user, 'write');",
    '  // permission validation moved to middleware',
  ])('flags removed line: %s, and not the same line added (S7.2-T15)', (line) => {
    const finding = authCheck(`-${line}`)

    expect(finding).toMatchObject({ ruleId: 'R002', severity: 'high', filename: 'src/a.ts' })
    expect(finding?.evidence).toBe(line.trim())
    expect(authChecks(`+${line}`)).toEqual([])
  })

  it('matches case-insensitively', () => {
    expect(codeRuleIds('-if (USER.ISADMIN) {')).toContain('R002')
  })

  it('does not match a pattern word embedded in a longer identifier', () => {
    expect(codeRuleIds('+const hasPermissionsCache = new Map();')).not.toContain('R002')
  })

  it('reports every removed check in the file, in line order (S7.2-T15)', () => {
    const findings = authChecks("-if (user.isAdmin) {\n-if (user.hasPermission('x')) {")

    expect(findings.map((f) => f.evidence)).toEqual([
      'if (user.isAdmin) {',
      "if (user.hasPermission('x')) {",
    ])
  })

  it('flags a removed permission check', () => {
    const finding = authCheck("-  if (!user.hasPermission('admin')) return res.status(403);")

    expect(finding).toMatchObject({ ruleId: 'R002', severity: 'high' })
    expect(finding?.message).toContain('check removed')
  })

  it('reports only the removed check when a different kind is added (S7.2-T15)', () => {
    const findings = authChecks("+if (user.isAdmin) {\n-if (!user.hasPermission('admin')) {")

    expect(findings.map((f) => [f.change, f.evidence])).toEqual([
      ['removed', "if (!user.hasPermission('admin')) {"],
    ])
  })

  it('reports nothing for a re-indented (moved) check (S7.2-T15)', () => {
    expect(
      authChecks("-if (!user.hasPermission('admin')) {\n+    if (!user.hasPermission('admin')) {"),
    ).toEqual([])
  })

  describe('does not fire on non-auth-logic lines', () => {
    it.each([
      // biome-ignore lint/suspicious/noTemplateCurlyInString: diff text containing a JS template literal.
      '+  headers: { Authorization: `Bearer ${token}` },',
      '+// TODO auth check',
    ])('%s', (patch) => {
      expect(codeRuleIds(patch)).not.toContain('R002')
    })
  })
})
