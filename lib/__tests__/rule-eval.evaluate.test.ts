/**
 * lib/rule-eval/evaluate.ts (E1, #181): end to end on tiny inline cases, with no network. R09
 * (window.location set from a dynamic value) stands in for any rule.
 */
import { describe, expect, it } from 'vitest'
import { PRFileStatus } from '../diff/constants/file'
import { evaluateCases, runRuleEval } from '../rule-eval/evaluate'
import type { EvalCase } from '../types/rule-eval/score'

const evalCase = (id: string, expected: string[], added: string): EvalCase => ({
  id,
  description: id,
  source: 'inline test case',
  expected,
  files: [
    {
      filename: 'src/pages/redirect.ts',
      status: PRFileStatus.Modified,
      patch: `@@ -1 +1 @@\n-  window.location.href = '/home'\n+${added}`,
    },
  ],
})

const REDIRECT = evalCase('redirect', ['R09'], '  window.location.href = next')
const CLEAN = evalCase('clean', [], "  window.location.href = '/dashboard'")

describe('evaluateCases', () => {
  it('scores what the analysis flags against the labels', () => {
    const score = evaluateCases([REDIRECT, CLEAN])

    expect(score.caseCount).toBe(2)
    expect(score.rules.find((r) => r.ruleId === 'R09')).toMatchObject({
      truePositives: 1,
      falsePositives: 0,
      falseNegatives: 0,
    })
    expect(score.falseAlarms).toEqual([])
    expect(score.misses).toEqual([])
    expect(score.cleanCasesWithAlarms).toEqual([])
  })

  it('reports a flagged rule the labels miss as a false alarm on a clean case', () => {
    const score = evaluateCases([{ ...REDIRECT, id: 'mislabelled', expected: [] }])

    expect(score.falseAlarms).toEqual([{ caseId: 'mislabelled', ruleId: 'R09' }])
    expect(score.cleanCasesWithAlarms).toEqual(['mislabelled'])
  })

  it('scores every rule in the rule table, even with no cases', () => {
    const ruleIds = evaluateCases([]).rules.map((r) => r.ruleId)

    expect(ruleIds).toContain('R01')
    expect(ruleIds).toContain('R09')
  })
})

describe('runRuleEval', () => {
  it('validates the cases and returns the printable report', () => {
    expect(runRuleEval([REDIRECT, CLEAN])).toMatch(/^Cases: 2\n/)
  })

  // Saved cases keep the old IDs (S8-C1); the report uses today's.
  it("scores a saved case's old rule ID under today's", () => {
    const report = runRuleEval([{ ...REDIRECT, expected: ['R015'] }])

    expect(report).toMatch(/^R09 +1 +0 +0 /m)
    expect(report).not.toContain('R015')
  })

  it('throws on a case with an unknown rule ID', () => {
    expect(() => runRuleEval([{ ...REDIRECT, expected: ['R999'] }])).toThrow()
  })
})
