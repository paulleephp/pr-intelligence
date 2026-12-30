/**
 * R11 - hard-coded OAuth state or nonce (S7.2-T22; medium, the user, 2026-12-25): an added line
 * with an OAuth request parameter and a literal `state=` or `nonce=`. One finding per file.
 * The regexes: oauth-regex.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch, js } from './fixtures/rules'

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')

const BRIEF_URL = js(
  'return `#{getAPIURL()}/users/login/?client_id=#{oidClientID}&state=fj8o3n7bdy1op5&nonce=13sfaed52le09&redirect_uri=#{redirectURL}`',
)

describe('R11 - hard-coded OAuth state or nonce', () => {
  it('flags the brief case, quoting the state', () => {
    expect(getCodeReportForPatch(added(BRIEF_URL)).fixedOAuthState).toMatchObject({
      ruleId: 'R11',
      severity: 'medium',
      line: 1,
      evidence: BRIEF_URL.trim(),
      message: 'Hard-coded OAuth state or nonce in src/a.ts: "&state=fj8o3n7bdy1op5"',
    })
  })

  it.each([
    [
      'a fixed nonce in a concatenation',
      '"?response_type=code&nonce=abc&client_id=" + id',
      '&nonce=abc',
    ],
    [
      'a fixed state at the end of the string',
      "'/authorize?redirect_uri=x&state=fixed'",
      '&state=fixed',
    ],
  ])('flags %s', (_, line, match) => {
    expect(getCodeReportForPatch(added(line)).fixedOAuthState?.message).toBe(
      `Hard-coded OAuth state or nonce in src/a.ts: "${match}"`,
    )
  })

  it.each([
    [
      'a random state',
      js('`#{base}/authorize?client_id=#{id}&state=#{crypto.randomUUID()}&redirect_uri=#{cb}`'),
    ],
    [
      'state=open in an API call',
      js('fetch(`https://api.github.com/repos/#{repo}/issues?state=open&per_page=100`)'),
    ],
    ['a literal then an interpolation', js('`/auth?client_id=#{id}&state=abc#{suffix}`')],
    ['a concatenated state', "'/auth?client_id=' + id + '&state=' + state"],
    ['a fixed state with no OAuth parameter on the line', "const url = '/list?state=closed';"],
  ])('does not flag %s', (_, line) => {
    expect(codeRuleIds(added(line))).not.toContain('R11')
  })

  it('gives one finding per file, at the first matching line', () => {
    const lines = ["'/a?client_id=x&state=one'", "'/b?client_id=x&state=two'"]

    expect(getCodeReportForPatch(added(...lines)).fixedOAuthState).toMatchObject({
      line: 1,
      evidence: lines[0],
    })
  })

  it('ignores removed and context lines', () => {
    const patch = "-'/a?client_id=x&state=one'\n '/b?client_id=x&state=two'"

    expect(codeRuleIds(patch)).not.toContain('R11')
  })

  it('scans JS/TS files only', () => {
    const patch = `@@ -1 +1 @@\n+${"'/a?client_id=x&state=one'"}`

    expect(analyzedRuleIds('src/a.ts', patch)).toContain('R11')
    expect(analyzedRuleIds('docs/oauth.md', patch)).not.toContain('R11')
    expect(analyzedRuleIds('config/app.yml', patch)).not.toContain('R11')
  })

  it('counts in the aggregate as one medium finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({ filename: 'src/a.ts', patch: `@@ -1 +1 @@\n+'/a?client_id=x&state=one'` }),
    ])

    expect(aggregate.ruleCounts).toContainEqual(
      expect.objectContaining({
        ruleId: 'R11',
        condition: 'Hard-coded OAuth state or nonce',
        severity: 'medium',
        count: 1,
      }),
    )
    expect(aggregate.findings.find((f) => f.ruleId === 'R11')?.id).toBe('R11:src/a.ts:1')
  })

  // KNOWN GAP: the OAuth parameter and the fixed state must be on one line.
  it.fails('flags a fixed state on a line after the client_id', () => {
    const lines = ["const url = '/authorize?client_id=' + id +", "  '&state=fixed'"]

    expect(codeRuleIds(added(...lines))).toContain('R11')
  })
})
