/**
 * R13 - TLS certificate checks turned off (S8-C2; high, the user, 2026-12-26): an added line that
 * sets rejectUnauthorized or strictSSL to false, NODE_TLS_REJECT_UNAUTHORIZED to 0, or an Agent's
 * insecure to true. One finding per file. The regexes: TLS_CHECK_OFF_PATTERNS in lib/diff/regex/tls.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch } from './fixtures/rules'

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const tls = (patch: string) => getCodeReportForPatch(patch).tlsChecksOff

describe('R13 - TLS certificate checks turned off', () => {
  it.each([
    'const agent = new https.Agent({ rejectUnauthorized: false })',
    'opts.rejectUnauthorized = false',
    "const o = { 'rejectUnauthorized': false }",
    'const o = { "rejectUnauthorized" : false }',
    "process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'",
    'process.env[\'NODE_TLS_REJECT_UNAUTHORIZED\'] = "0"',
    "env: { NODE_TLS_REJECT_UNAUTHORIZED: '0' }",
    'process.env.NODE_TLS_REJECT_UNAUTHORIZED = 0',
    'request({ url, strictSSL: false })',
    'config.strictSSL = false',
    'const agent = new https.Agent({ keepAlive: true, insecure: true })',
    'new Agent({ insecure: true })',
  ])('flags %s', (line) => {
    expect(tls(added(line))).toMatchObject({ ruleId: 'R13', severity: 'high', line: 1 })
  })

  it.each([
    'new https.Agent({ rejectUnauthorized: true })',
    'new https.Agent({ rejectUnauthorized: !isDev })',
    "new https.Agent({ rejectUnauthorized: process.env.NODE_ENV === 'production' })",
    'opts.rejectUnauthorized = falsey',
    "if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') warn()",
    "if (process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0') ok()",
    "process.env.NODE_TLS_REJECT_UNAUTHORIZED = '1'",
    "process.env.NODE_TLS_REJECT_UNAUTHORIZED = '01'",
    'request({ url, strictSSL: true })',
    'const flags = { insecure: true }',
    'new https.Agent({ insecure: false })',
    'const rejectUnauthorizedFalse = 1',
  ])('does not flag %s', (line) => {
    expect(codeRuleIds(added(line))).not.toContain('R13')
  })

  it('quotes the setting in the message', () => {
    expect(
      tls(added('const agent = new https.Agent({ rejectUnauthorized: false });')),
    ).toMatchObject({
      message: 'TLS certificate checks turned off in src/a.ts: "rejectUnauthorized: false"',
      evidence: 'const agent = new https.Agent({ rejectUnauthorized: false });',
    })
  })

  it('quotes an insecure Agent from the Agent on', () => {
    expect(tls(added('new https.Agent({ keepAlive: true, insecure: true })'))?.message).toBe(
      'TLS certificate checks turned off in src/a.ts: "Agent({ keepAlive: true, insecure: true"',
    )
  })

  it('gives one finding per file, at the first matching line', () => {
    const patch = added('x()', 'opts.strictSSL = false', 'opts.rejectUnauthorized = false')

    expect(tls(patch)?.line).toBe(2)
    expect(codeRuleIds(patch).filter((id) => id === 'R13')).toHaveLength(1)
  })

  it('ignores removed and context lines', () => {
    const patch = '-opts.rejectUnauthorized = false\n opts.strictSSL = false'

    expect(codeRuleIds(patch)).not.toContain('R13')
  })

  it('scans JS/TS files only', () => {
    const patch = '@@ -1 +1 @@\n+opts.rejectUnauthorized = false'

    expect(analyzedRuleIds('src/a.mjs', patch)).toContain('R13')
    expect(analyzedRuleIds('.npmrc', '@@ -1 +1 @@\n+strict-ssl=false')).not.toContain('R13')
    expect(analyzedRuleIds('config/app.yml', patch)).not.toContain('R13')
  })

  it('counts in the aggregate as one high finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({
        filename: 'src/a.ts',
        patch: '@@ -1 +1,2 @@\n+a.rejectUnauthorized = false\n+b.strictSSL = false',
      }),
    ])

    expect(aggregate.ruleCounts).toEqual([
      {
        ruleId: 'R13',
        condition: 'TLS certificate checks turned off',
        severity: 'high',
        count: 1,
      },
    ])
    expect(aggregate.overallSeverity).toBe('high')
  })

  // KNOWN GAP (as R10): comments aren't stripped, so a comment quoting the setting is flagged.
  it.fails('does not flag a comment quoting rejectUnauthorized: false', () => {
    expect(codeRuleIds(added('// never set rejectUnauthorized: false here'))).not.toContain('R13')
  })
})
