/**
 * R002 additions in S7.2-T14 (lib/diff/regex/auth-check.ts, lib/diff/code.ts):
 * `has(Any|All)Permission(s)(` joins AUTH_CHECK_PATTERNS, and REMOVED_AUTH_CHECK_PATTERNS catch a
 * removed `throw new Unauthorized/Forbidden…`. A throw counts only on removed lines, and only when
 * the file has more removed than added throws, so an edit in place doesn't flag.
 */
import { describe, expect, it } from 'vitest'
import { code, codeRuleIds } from './fixtures/rules'

const removedMessage = (quoted: string) =>
  `Authentication/authorization check removed in src/a.ts: "${quoted}"`

describe('R002 - any/all permission checks (S7.2-T14)', () => {
  it.each([
    ["-if (!user.hasAnyPermission(['read', 'write'])) {", 'hasAnyPermission('],
    ['-  if (!hasAllPermissions(perms)) return', 'hasAllPermissions('],
    ['-if (!acl.hasAllPermission (list)) {', 'hasAllPermission ('],
    ['-if (!ctx.user?.hasAnyPermissions([X])) {', 'hasAnyPermissions('],
  ])('flags removed line %s as "check removed", quoting %j', (patch, quoted) => {
    const finding = code(patch).authPatterns

    expect(finding).toMatchObject({ ruleId: 'R002', severity: 'high' })
    expect(finding?.message).toBe(removedMessage(quoted))
    expect(finding?.evidence).toBe(patch.slice(1).trim())
  })

  it.each(["+if (user.hasAnyPermission(['admin'])) {", '+if (USER.HASALLPERMISSIONS(LIST)) {'])(
    'flags added line %s as "logic changed"',
    (patch) => {
      expect(code(patch).authPatterns?.message).toContain('logic changed')
    },
  )

  it.each([
    "-if (!user.hasAnyRole(['admin'])) {",
    '-const hasAnyPermissionCache = new Map()',
    '-if (!rehasAnyPermission(list)) {',
    '-if (!user.hasSomePermissions(list)) {',
  ])("doesn't flag %s", (patch) => {
    expect(codeRuleIds(patch)).not.toContain('R002')
  })
})

describe('R002 - removed unauthorized/forbidden throws (S7.2-T14)', () => {
  describe('a net removal', () => {
    it.each([
      'throw new UnauthorizedException()',
      "throw new ForbiddenException('Admins only')",
      'throw new UnauthorizedError("Sign in first")',
      'throw   new   ForbiddenError(msg)',
    ])('flags removed %s as "check removed"', (line) => {
      const finding = code(`-  if (!user) ${line};`).authPatterns

      expect(finding).toMatchObject({ ruleId: 'R002', severity: 'high' })
      expect(finding?.message).toContain('check removed')
      expect(finding?.evidence).toBe(`if (!user) ${line};`)
    })

    it('flags when the file loses more throws than it gains', () => {
      const finding = code(
        [
          "-  throw new ForbiddenException('a')",
          "-  throw new UnauthorizedException('b')",
          "+  throw new ForbiddenException('c')",
        ].join('\n'),
      ).authPatterns

      expect(finding?.message).toContain('check removed')
      expect(finding?.evidence).toBe("throw new ForbiddenException('a')")
    })
  })

  describe('an edit in place', () => {
    it.each([
      [
        'a new message',
        "-  throw new ForbiddenException('Admins only')\n+  throw new ForbiddenException('Admin role required')",
      ],
      [
        'other quotes',
        '-  throw new UnauthorizedException(\'x\')\n+  throw new UnauthorizedException("x")',
      ],
      [
        'a throw split over lines',
        "-  throw new UnauthorizedException('x')\n+  throw new UnauthorizedException(\n+    'x',\n+  )",
      ],
      [
        'one exception swapped for the other',
        '-  throw new UnauthorizedException()\n+  throw new ForbiddenException()',
      ],
    ])("doesn't flag %s", (_, patch) => {
      expect(codeRuleIds(patch)).not.toContain('R002')
    })

    it('still flags another check removed beside it', () => {
      const finding = code(
        [
          '-if (!user.isAdmin) {',
          "-  throw new ForbiddenException('a')",
          "+  throw new ForbiddenException('b')",
        ].join('\n'),
      ).authPatterns

      expect(finding?.message).toBe(removedMessage('if (!user.isAdmin'))
    })
  })

  describe('lines that are not a removed throw', () => {
    it.each([
      ['an added throw', "+  throw new ForbiddenException('Admins only')"],
      ['another exception', "-  throw new NotFoundException('No such user')"],
      ['a new error without throw', '-  const error = new ForbiddenException()'],
      ['a longer class name', '-  throw new ForbiddenExceptionFilter()'],
      ['a returned error', '-  return new UnauthorizedError()'],
    ])("doesn't flag %s", (_, patch) => {
      expect(codeRuleIds(patch)).not.toContain('R002')
    })
  })
})
