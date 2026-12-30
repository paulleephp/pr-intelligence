/**
 * `line` on findings through analyzeDiff (S4-T4, SPRINT4.md "Line numbers and stable IDs on
 * findings"). A finding from an added line records that line's number in the new file. Path rules
 * and findings from removed lines have no line. Ids are in findings.ids.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { getCodeReport } from '@/lib/diff/code'
import { analyzeDiff } from '@/lib/diff/core'
import { getSecretsReport } from '@/lib/diff/secret'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { patchLines } from './fixtures/diff'
import { file, MOCK_SECRETS } from './fixtures/rules'

const { ghp } = MOCK_SECRETS

const findingsOf = (...files: ChangedFile[]) => analyzeDiff(files).aggregate.findings
const ruleFindings = (ruleId: string, ...files: ChangedFile[]) =>
  findingsOf(...files).filter((f) => f.ruleId === ruleId)

/** Two hunks. `flagged` is line 52 of the new file, after removed lines and another added line. */
const flaggedAt52 = (flagged: string) =>
  patchLines('@@ -1,3 +1,3 @@', ' a', '-b', '+c', ' d').concat(
    '\n',
    patchLines('@@ -40,4 +50,5 @@', ' e', '-f', '-g', '+h', `+${flagged}`, ' i'),
  )

const AUTH_CHECK = "  if (!user.hasPermission('admin')) return res.status(403);"

describe('finding lines', () => {
  it.each([
    ['R02', 'src/a.ts', '@Public()'],
    ['R03', 'src/a.ts', `const github_token = "${ghp}";`],
    ['R06', 'src/a.ts', 'const d = md5(input);'],
    ['R07', 'src/a.ts', 'const hash = await bcrypt.hash(password, 10);'],
    ['R09', 'src/a.ts', 'window.location.href = next;'],
    ['R10', 'src/a.ts', 'eval(code);'],
    ['R11', 'src/a.ts', "const url = '/authorize?client_id=x&state=fixed';"],
  ])('records the new-file line of the flagged added line for %s', (ruleId, filename, flagged) => {
    const withLines = ruleFindings(ruleId, file({ filename, patch: flaggedAt52(flagged) })).filter(
      (f) => f.line !== undefined,
    )

    expect(withLines.map((f) => [f.line, f.evidence])).toEqual([[52, expect.any(String)]])
  })

  describe('R02', () => {
    // A removed line has no position in the new file (PR #21), so since S7.2-T15 it gives the
    // old file's line instead, and its id says so.
    it('has oldLine, no line, and id R02:<file>:old<n>, when the check was removed', () => {
      const patch = patchLines(
        '@@ -10,3 +10,2 @@',
        ' const a = 1;',
        `-${AUTH_CHECK}`,
        ' const b = 2;',
      )
      const [finding] = ruleFindings('R02', file({ filename: 'src/a.ts', patch }))

      expect(finding).toMatchObject({ change: 'removed', oldLine: 11, id: 'R02:src/a.ts:old11' })
      expect(finding.message).toContain('check removed')
      expect(finding).not.toHaveProperty('line')
    })

    it('has line, no oldLine, and id R02:<file>:<line>, when the check was edited', () => {
      const patch = patchLines(
        '@@ -10,3 +10,3 @@',
        ' const a = 1;',
        `-${AUTH_CHECK}`,
        "+  if (!user.hasPermission('owner')) return res.status(403);",
        ' const b = 2;',
      )
      const findings = ruleFindings('R02', file({ filename: 'src/a.ts', patch }))

      expect(findings).toHaveLength(1)
      expect(findings[0]).toMatchObject({ change: 'changed', line: 11, id: 'R02:src/a.ts:11' })
      expect(findings[0]).not.toHaveProperty('oldLine')
    })

    it('has line, no oldLine, and id R02:<file>:<line>, for an added open-route decorator', () => {
      const patch = patchLines('@@ -10,2 +10,3 @@', ' a', '+@Public()', ' b')
      const [finding] = ruleFindings('R02', file({ filename: 'src/a.ts', patch }))

      expect(finding).toMatchObject({ change: 'removed', line: 11, id: 'R02:src/a.ts:11' })
      expect(finding).not.toHaveProperty('oldLine')
    })

    it('gives a removed check and an opened route each their own line and id', () => {
      const patch = patchLines('@@ -1,2 +1,2 @@', `-${AUTH_CHECK}`, '+@Public()', ' }')
      const findings = ruleFindings('R02', file({ filename: 'src/a.ts', patch }))

      expect(
        findings.map(({ change, line, oldLine, id }) => ({ change, line, oldLine, id })),
      ).toEqual([
        { change: 'removed', line: undefined, oldLine: 1, id: 'R02:src/a.ts:old1' },
        { change: 'removed', line: 1, oldLine: undefined, id: 'R02:src/a.ts:1' },
      ])
    })
  })

  it('has no line on path-rule findings, with or without a patch', () => {
    const removed = { additions: 0, deletions: 12, patch: '', status: 'removed' } as const
    const findings = findingsOf(
      file({ filename: 'src/auth/login.ts' }),
      file({ filename: 'src/__tests__/format.test.ts', ...removed }),
      file({ filename: 'src/security/policy.ts' }),
    )

    expect(findings.map((f) => f.ruleId).sort()).toEqual(['R01', 'R05', 'R08'])
    for (const finding of findings) {
      expect(finding).not.toHaveProperty('line')
    }
  })

  // DiffHunks.addedLineNumbers is optional (decided 2026-11-24): hunks built without it, as some
  // rule tests do, give findings without a line.
  describe('hunks without addedLineNumbers', () => {
    const hunks = (...added: string[]) => ({ added, removed: [], context: [] })

    it.each([
      [
        'R10',
        () => getCodeReport({ hunks: hunks('eval(x);'), filename: 'src/a.ts' }).dangerousCodeCalls,
      ],
      [
        'R03',
        () =>
          getSecretsReport({
            hunks: hunks(`const github_token = "${ghp}";`),
            filename: 'src/a.ts',
          }).secret,
      ],
    ])('give a %s finding with no line', (ruleId, find) => {
      const finding = find()

      expect(finding?.ruleId).toBe(ruleId)
      expect(finding).not.toHaveProperty('line')
    })
  })
})
