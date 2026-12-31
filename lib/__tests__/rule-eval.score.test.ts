/**
 * lib/rule-eval/score.ts: scoreOutcomes (E1, #181). A rule counts once per case: TP when flagged
 * and expected, FP when flagged only, FN when expected only.
 */
import { describe, expect, it } from 'vitest'
import { scoreOutcomes } from '../rule-eval/score'
import type { CaseOutcome, RuleScore } from '../types/rule-eval/score'

const outcome = (id: string, expected: string[], flagged: string[]): CaseOutcome => ({
  id,
  expected,
  flagged,
})

const ruleScore = (rules: RuleScore[], ruleId: string): RuleScore | undefined =>
  rules.find((r) => r.ruleId === ruleId)

describe('scoreOutcomes', () => {
  it('counts TP, FP and FN per case and computes precision and recall', () => {
    const { rules } = scoreOutcomes(
      ['R01'],
      [
        outcome('tp-1', ['R01'], ['R01']),
        outcome('tp-2', ['R01'], ['R01']),
        outcome('tp-3', ['R01'], ['R01']),
        outcome('fp', [], ['R01']),
        outcome('fn-1', ['R01'], []),
        outcome('fn-2', ['R01'], []),
        outcome('none', [], []),
      ],
    )

    expect(ruleScore(rules, 'R01')).toEqual({
      ruleId: 'R01',
      truePositives: 3,
      falsePositives: 1,
      falseNegatives: 2,
      precision: 0.75,
      recall: 0.6,
    })
  })

  it.each<[string, CaseOutcome[], number | null, number | null]>([
    ['never flagged nor expected', [outcome('a', [], [])], null, null],
    ['only missed (nothing flagged)', [outcome('a', ['R01'], [])], null, 0],
    ['only false alarms (nothing expected)', [outcome('a', [], ['R01'])], 0, null],
  ])('gives null for a 0 denominator when the rule is %s', (_, outcomes, precision, recall) => {
    const { rules } = scoreOutcomes(['R01'], outcomes)

    expect(ruleScore(rules, 'R01')).toMatchObject({ precision, recall })
  })

  it('scores every given rule, sorted, even with no cases', () => {
    const score = scoreOutcomes(['R05', 'R02'], [])

    expect(score.caseCount).toBe(0)
    expect(score.rules.map((r) => r.ruleId)).toEqual(['R02', 'R05'])
    expect(score.rules.every((r) => r.precision === null && r.recall === null)).toBe(true)
  })

  it('also scores rule IDs found only in the labels or only in the output', () => {
    const { rules } = scoreOutcomes(
      ['R01'],
      [outcome('a', ['R099'], []), outcome('b', [], ['R050'])],
    )

    expect(rules.map((r) => r.ruleId)).toEqual(['R01', 'R050', 'R099'])
    expect(ruleScore(rules, 'R099')).toMatchObject({ falseNegatives: 1, recall: 0 })
    expect(ruleScore(rules, 'R050')).toMatchObject({ falsePositives: 1, precision: 0 })
  })

  it('lists false alarms (flagged, not expected) and misses (expected, not flagged) per case', () => {
    const score = scoreOutcomes(
      ['R01', 'R02', 'R03'],
      [
        outcome('mixed', ['R01', 'R02'], ['R01', 'R03']),
        outcome('right', ['R02'], ['R02']),
        outcome('missed', ['R03'], []),
      ],
    )

    expect(score.falseAlarms).toEqual([{ caseId: 'mixed', ruleId: 'R03' }])
    expect(score.misses).toEqual([
      { caseId: 'mixed', ruleId: 'R02' },
      { caseId: 'missed', ruleId: 'R03' },
    ])
  })

  it('lists clean cases (expected []) with any alarm, and only those', () => {
    const score = scoreOutcomes(
      ['R01'],
      [
        outcome('clean-quiet', [], []),
        outcome('clean-noisy', [], ['R01']),
        outcome('labelled-noisy', ['R02'], ['R01']),
      ],
    )

    expect(score.cleanCasesWithAlarms).toEqual(['clean-noisy'])
    expect(score.caseCount).toBe(3)
  })
})
