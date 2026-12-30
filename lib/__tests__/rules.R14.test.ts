/**
 * R14 - JWT not verified (S8-C2; high, the user, 2026-12-26): jsonwebtoken's decode() in a file
 * whose patch shows no JWT verify call, the `none` algorithm, or ignoreExpiration: true. One
 * finding per file. The regexes: lib/diff/regex/jwt.ts; the verify gate: jwtPatterns in code.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch } from './fixtures/rules'

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const jwt = (patch: string) => getCodeReportForPatch(patch).unverifiedJwt
const flags = (patch: string) => codeRuleIds(patch).includes('R14')

const DECODE = '+const claims = jwt.decode(token)'

describe('R14 - JWT not verified', () => {
  it.each([
    'const claims = jwt.decode(token)',
    'const { payload } = jsonwebtoken.decode(token, { complete: true })',
    'const c = jwt.decode (token)',
    "jwt.verify(token, key, { algorithms: ['HS256', 'none'] })",
    'jwt.verify(token, key, { algorithms: ["none"] })',
    "jwt.sign(claims, '', { algorithm: 'none' })",
    "jwt.sign(claims, '', { algorithm: 'NONE' })",
    "const opts = { 'algorithm': 'None' }",
    'jwt.verify(token, key, { ignoreExpiration: true })',
  ])('flags %s', (line) => {
    expect(jwt(added(line))).toMatchObject({ ruleId: 'R14', severity: 'high', line: 1 })
  })

  it.each([
    'const claims = jwtDecode(token)',
    'const s = base64.decode(s)',
    "jwt.verify(token, key, { algorithms: ['RS256'] })",
    'jwt.verify(token, key, { ignoreExpiration: false })',
    "jwt.sign(claims, key, { algorithm: 'HS256', mode: 'none' })",
  ])('does not flag %s', (line) => {
    expect(flags(added(line))).toBe(false)
  })
})

describe('R14 - a verify call in the patch clears decode()', () => {
  it.each([
    'jwt.verify(token, key)',
    'jsonwebtoken.verify(token, key)',
    'verify(token, key)',
    'const ok = await verify(token, key)',
    'const ok = verify(token, key)',
    'check(verify(token, key))',
    'await jwtVerify(token, jwks)',
    'await jose.jwtVerify(token, jwks)',
  ])('on an added line: %s', (line) => {
    expect(flags(`${DECODE}\n+${line}`)).toBe(false)
  })

  it('on an unchanged line, before or after the decode', () => {
    expect(flags(` jwt.verify(token, key)\n${DECODE}`)).toBe(false)
    expect(flags(`${DECODE}\n await jwtVerify(token, jwks)`)).toBe(false)
  })

  it.each([
    'await argon2.verify(hash, password)',
    'webhook.verify(body, signature)',
    'this.verify(token)',
    'otp.verify({ token, secret })',
    'const ok = verifyToken(token)',
  ])('but not a verify that is not a JWT one: %s', (line) => {
    expect(flags(`${DECODE}\n+${line}`)).toBe(true)
  })

  it('but not a verify only on a removed line (rule-eval case 72)', () => {
    expect(flags(`-const claims = jwt.verify(token, key)\n${DECODE}`)).toBe(true)
  })

  it('does not clear the none algorithm or ignoreExpiration', () => {
    expect(flags(added("jwt.verify(token, key, { algorithms: ['none'] })"))).toBe(true)
    expect(flags(added('jwt.verify(token, key)', 'const o = { ignoreExpiration: true }'))).toBe(
      true,
    )
  })
})

describe('R14 - findings', () => {
  it('quotes the match in the message', () => {
    expect(jwt(DECODE)).toMatchObject({
      message: 'JWT not verified in src/a.ts: "jwt.decode("',
      evidence: 'const claims = jwt.decode(token)',
    })
    expect(jwt(added('jwt.verify(t, k, { ignoreExpiration: true })'))?.message).toBe(
      'JWT not verified in src/a.ts: "ignoreExpiration: true"',
    )
  })

  it('gives one finding per file, at the first matching line', () => {
    const patch = added('x()', 'const o = { ignoreExpiration: true }', 'jwt.decode(token)')

    expect(jwt(patch)?.line).toBe(2)
    expect(codeRuleIds(patch).filter((id) => id === 'R14')).toHaveLength(1)
  })

  it('ignores removed and context lines', () => {
    expect(flags('-const claims = jwt.decode(token)\n const o = { ignoreExpiration: true }')).toBe(
      false,
    )
  })

  it('scans JS/TS files only', () => {
    const patch = `@@ -1 +1 @@\n${DECODE}`

    expect(analyzedRuleIds('src/auth.ts', patch)).toContain('R14')
    expect(analyzedRuleIds('app/auth.py', patch)).not.toContain('R14')
  })

  it('counts in the aggregate as one high finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({ filename: 'src/a.ts', patch: `@@ -1 +1,2 @@\n${DECODE}\n+jwt.decode(other)` }),
    ])

    expect(aggregate.ruleCounts).toEqual([
      { ruleId: 'R14', condition: 'JWT not verified', severity: 'high', count: 1 },
    ])
    expect(aggregate.overallSeverity).toBe('high')
  })
})
