/**
 * R15 - Math.random() used for a secret (S8-C2; medium, the user, 2026-12-26): an added line that
 * assigns a value made with Math.random() to a name that marks a secret (token, salt, otp, apiKey,
 * resetCode…). One finding per file. Code: lib/diff/weak-random.ts, regexes in
 * lib/diff/regex/weak-random.ts.
 */
// biome-ignore-all lint/suspicious/noTemplateCurlyInString: the strings are diff text with JS template literals.
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { isSecretName } from '@/lib/diff/weak-random'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch } from './fixtures/rules'

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const weak = (patch: string) => getCodeReportForPatch(patch).weakRandomSecret
const flags = (line: string) => codeRuleIds(added(line)).includes('R15')

describe('R15 - Math.random() for a secret', () => {
  it.each([
    'const token = Math.random().toString(36)',
    'user.resetCode = String(Math.random()).slice(2, 8)',
    'const body = { csrf_token: Math.random().toString(36) }',
    'this.salt = Math.random()',
    'const otp = Math.floor(100000 + Math.random() * 900000)',
    'const sessionId = `${Date.now()}-${Math.random()}`',
    `const o = { 'apiKey': Math.random().toString(36) }`,
    'let inviteToken = generate(len, Math.random())',
    'const PIN = Math.floor(Math.random() * 10000)',
    'const signingKey = Math.random().toString(36)',
    'const res = { id: user.id, token: Math.random().toString(36) }',
    'const nonce = Math.random ( )',
    'const xsrf = Math.random()',
    'const passwd = Math.random().toString(36)',
  ])('flags %s', (line) => {
    expect(weak(added(line))).toMatchObject({ ruleId: 'R15', severity: 'medium', line: 1 })
  })

  it.each([
    'const token: string = Math.random().toString(36)',
    'let otp: number = Math.floor(Math.random() * 1e6)',
    'private readonly csrfToken: string | null = Math.random().toString(36)',
    'const salts: Array<string> = [String(Math.random())]',
  ])('reads past a type annotation: %s', (line) => {
    expect(flags(line)).toBe(true)
  })

  it.each([
    'const jitter = Math.random() * 100',
    'const jitter: number = Math.random() * 100',
    '<li key={Math.random()}>',
    'const item = { key: Math.random() }',
    'const id = Math.random().toString(36)',
    'const code = Math.random()',
    'const keys = Math.random()',
    'const codes = Math.random()',
    'const footprint = Math.random()',
    'const keyframes = Math.random()',
    'if (token === Math.random()) {',
    'const delay = Math.random() * tokenTtl',
    'const o = { token: a, id: Math.random() }',
    'shuffle(items, Math.random())',
    'const token = crypto.randomUUID()',
  ])('does not flag %s', (line) => {
    expect(flags(line)).toBe(false)
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): the value stops at a `:`, so a ternary's last branch is missed.
  it.fails(`flags token = isDev ? 'x' : Math.random()`, () => {
    expect(flags(`const token = isDev ? 'x' : Math.random().toString(36)`)).toBe(true)
  })
})

describe('isSecretName', () => {
  it.each([
    'token',
    'resetCode',
    'csrf_token',
    'apiKey',
    'apikey',
    'api-key',
    'PIN',
    'sessionId',
    'tokens',
    'salts',
    'apiKeys',
    'passwords',
    'pins',
    '$secret',
  ])('%s names a secret', (name) => {
    expect(isSecretName(name)).toBe(true)
  })

  it.each(['key', 'code', 'keys', 'codes', 'id', 'jitter', 'footprint', 'keyframes', 'tokenizer'])(
    '%s does not',
    (name) => {
      expect(isSecretName(name)).toBe(false)
    },
  )
})

describe('R15 - findings', () => {
  it('quotes the assignment through the Math.random() call', () => {
    expect(weak(added('  const token = Math.random().toString(36);'))).toMatchObject({
      message: `Math.random() used for a secret in src/a.ts: "token = Math.random()"`,
      evidence: 'const token = Math.random().toString(36);',
    })
  })

  it('gives one finding per file, at the first', () => {
    const patch = added('x()', 'const salt = Math.random()', 'const otp = Math.random()')

    expect(weak(patch)?.line).toBe(2)
    expect(codeRuleIds(patch).filter((id) => id === 'R15')).toHaveLength(1)
  })

  it('ignores removed and context lines', () => {
    const patch = '-const salt = Math.random()\n const otp = Math.random()'

    expect(codeRuleIds(patch)).not.toContain('R15')
  })

  it('scans JS/TS files only', () => {
    const patch = '@@ -1 +1 @@\n+const token = Math.random().toString(36)'

    expect(analyzedRuleIds('src/a.jsx', patch)).toContain('R15')
    expect(analyzedRuleIds('app/a.py', patch)).not.toContain('R15')
  })

  it('counts in the aggregate as one medium finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({
        filename: 'src/a.ts',
        patch: '@@ -1 +1,2 @@\n+const salt = Math.random()\n+const otp = Math.random()',
      }),
    ])

    expect(aggregate.ruleCounts).toEqual([
      {
        ruleId: 'R15',
        condition: 'Math.random() used for a secret',
        severity: 'medium',
        count: 1,
      },
    ])
    expect(aggregate.overallSeverity).toBe('medium')
  })
})
