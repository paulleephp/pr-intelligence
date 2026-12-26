/**
 * R002's decorators only at the start of a line (S7.2-T24): the guard decorator in
 * AUTH_CHECK_PATTERNS and the open-route one in OPEN_ROUTE_PATTERNS, both `^\s*@`, so a string or
 * comment quoting one isn't a decorator. In any file, on added and removed lines.
 */
import { describe, expect, it } from 'vitest'
import { AUTH_CHECK_PATTERNS, OPEN_ROUTE_PATTERNS } from '@/lib/diff/regex/auth-check'
import { authChecks } from './fixtures/rules'

const matchesAny = (patterns: readonly RegExp[], line: string) =>
  patterns.some((pattern) => pattern.test(line))

describe('decorator anchors', () => {
  it.each(['@Public()', '  @Public()', '\t@AllowAnonymous()', '@SkipAuth()'])(
    'OPEN_ROUTE_PATTERNS matches %j',
    (line) => {
      expect(matchesAny(OPEN_ROUTE_PATTERNS, line)).toBe(true)
    },
  )

  it.each(["'@Public()'", '// @Public()', 'const d = "@Public()";', ' * @Public()'])(
    'OPEN_ROUTE_PATTERNS does not match %j',
    (line) => {
      expect(matchesAny(OPEN_ROUTE_PATTERNS, line)).toBe(false)
    },
  )

  it.each(['@UseGuards(AuthGuard)', "  @Roles('admin')"])(
    'AUTH_CHECK_PATTERNS matches %j',
    (line) => {
      expect(matchesAny(AUTH_CHECK_PATTERNS, line)).toBe(true)
    },
  )

  it.each([
    "expect(src).toContain('@UseGuards(AuthGuard)')",
    '// @UseGuards(AuthGuard)',
    'const s = \'@Roles("admin")\';',
  ])('AUTH_CHECK_PATTERNS does not match %j', (line) => {
    expect(matchesAny(AUTH_CHECK_PATTERNS, line)).toBe(false)
  })
})

describe('R002 decorators through the rule, in src/', () => {
  it.each(['+@Public()', '+  @Public()', '-@UseGuards(AuthGuard)', "-  @Roles('admin')"])(
    'flags %j',
    (patch) => {
      expect(authChecks(patch)).toHaveLength(1)
    },
  )

  it.each([
    "+const route = '@Public()';",
    '+// @Public()',
    "-expect(src).toContain('@UseGuards(AuthGuard)')",
    '-// @UseGuards(AuthGuard)',
    '-const s = \'@Roles("admin")\';',
  ])('does not flag %j', (patch) => {
    expect(authChecks(patch)).toEqual([])
  })

  // KNOWN GAP: only the first decorator on a line is at its start.
  it.fails('flags a second decorator on the same line', () => {
    expect(authChecks("+@Get(':id') @Public()")).toHaveLength(1)
  })

  it.fails('flags a removed guard after another decorator on the same line', () => {
    expect(authChecks("-@Get(':id') @UseGuards(AuthGuard)")).toHaveLength(1)
  })
})
