/**
 * scripts/ai-eval/part2/batches.ts (S7.2-T19): one message per PR, its findings grouped by area,
 * at most 5 per area. The cap spreads across files (the user, 2026-12-24: every finding needs the
 * same care), and the area says how many it left out.
 */
import { describe, expect, it } from 'vitest'
import { toPrBatches } from '../batches'
import type { EvalCase } from '../cases'

const AUTH = 'authentication and authorization'
const CODE = 'code execution and HTML rendering'

const evalCase = (n: number, file: string, area = AUTH, pr = 'https://github.com/o/r/pull/1') =>
  ({
    id: String(n),
    input: {
      pr: { title: `PR ${pr}` },
      area,
      finding: { id: String(n), file, line: { side: 'removed', number: n }, snippet: `-${n}` },
    },
    expected: { label: 'likely-harmless' },
    metadata: { n, source: pr, pr, ruleId: 'R002', context: 15, reason: 'why' },
  }) satisfies EvalCase

const ids = (cases: EvalCase[]) => cases.map((c) => c.id)

describe('toPrBatches', () => {
  it("makes one batch per PR, in order of each PR's first case", () => {
    const other = 'https://github.com/o/r/pull/2'
    const batches = toPrBatches([
      evalCase(1, 'a.ts'),
      evalCase(2, 'b.ts', AUTH, other),
      evalCase(3, 'a.ts'),
    ])

    expect(batches.map((b) => [b.pr, ids(b.sent)])).toEqual([
      ['https://github.com/o/r/pull/1', ['1', '3']],
      [other, ['2']],
    ])
  })

  it('builds the request: the PR text once, then the findings grouped by area', () => {
    const [batch] = toPrBatches([evalCase(1, 'a.ts'), evalCase(2, 'b.ts', CODE)])

    expect(batch.request).toEqual({
      pr: { title: 'PR https://github.com/o/r/pull/1' },
      areas: [
        { area: AUTH, findings: [evalCase(1, 'a.ts').input.finding] },
        { area: CODE, findings: [evalCase(2, 'b.ts', CODE).input.finding] },
      ],
    })
    expect(batch.omitted).toEqual([])
  })

  describe('the cap of 5 per area', () => {
    it('sends 5, says how many it left out, and leaves them out of sent', () => {
      const cases = [1, 2, 3, 4, 5, 6, 7].map((n) => evalCase(n, 'a.ts'))
      const [batch] = toPrBatches(cases)

      expect(ids(batch.sent)).toEqual(['1', '2', '3', '4', '5'])
      expect(ids(batch.omitted)).toEqual(['6', '7'])
      expect(batch.request.areas[0].omittedFindings).toBe(2)
    })

    // The motivating PR: one finding in encounter.resolver.ts, seven in club.resolver.ts.
    it('takes the first finding of each file, then the second, and so on', () => {
      const cases = [
        evalCase(1, 'encounter.ts'),
        ...[31, 32, 33, 34, 35, 36, 37].map((n) => evalCase(n, 'club.ts')),
      ]

      expect(ids(toPrBatches(cases)[0].sent)).toEqual(['1', '31', '32', '33', '34'])
    })

    it('reaches every file before a second finding of any', () => {
      const cases = [
        evalCase(1, 'a.ts'),
        evalCase(2, 'a.ts'),
        evalCase(3, 'a.ts'),
        evalCase(4, 'b.ts'),
        evalCase(5, 'c.ts'),
        evalCase(6, 'c.ts'),
        evalCase(7, 'd.ts'),
        evalCase(8, 'e.ts'),
        evalCase(9, 'f.ts'),
      ]

      expect(ids(toPrBatches(cases)[0].sent)).toEqual(['1', '4', '5', '7', '8'])
    })

    it('counts each area on its own', () => {
      const cases = [
        ...[1, 2, 3, 4, 5, 6].map((n) => evalCase(n, 'a.ts')),
        ...[7, 8].map((n) => evalCase(n, 'a.ts', CODE)),
      ]
      const [batch] = toPrBatches(cases)

      expect(
        batch.request.areas.map((a) => [a.area, a.findings.length, a.omittedFindings]),
      ).toEqual([
        [AUTH, 5, 1],
        [CODE, 2, undefined],
      ])
      expect(ids(batch.omitted)).toEqual(['6'])
    })

    it('has no omittedFindings at exactly 5', () => {
      const [batch] = toPrBatches([1, 2, 3, 4, 5].map((n) => evalCase(n, 'a.ts')))

      expect(batch.request.areas[0]).not.toHaveProperty('omittedFindings')
    })
  })
})
