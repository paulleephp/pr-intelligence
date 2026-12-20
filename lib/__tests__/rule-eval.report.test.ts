/**
 * lib/rule-eval/report.ts: formatReport (E1, #181). Plain text: one line per rule with percents,
 * '-' where precision or recall is null, then the lists with their counts.
 */
import { describe, expect, it } from 'vitest'
import { formatReport } from '../rule-eval/report'
import type { EvalScore, RuleScore } from '../types/rule-eval/score'

const rule = (ruleId: string, overrides: Partial<RuleScore> = {}): RuleScore => ({
  ruleId,
  truePositives: 0,
  falsePositives: 0,
  falseNegatives: 0,
  precision: null,
  recall: null,
  ...overrides,
})

const EMPTY: EvalScore = {
  caseCount: 0,
  rules: [],
  falseAlarms: [],
  misses: [],
  cleanCasesWithAlarms: [],
}

const lines = (score: EvalScore): string[] => formatReport(score).split('\n')

describe('formatReport', () => {
  it('prints the case count, the header and one aligned line per rule', () => {
    const report = lines({
      ...EMPTY,
      caseCount: 50,
      rules: [
        rule('R001', {
          truePositives: 5,
          falsePositives: 2,
          falseNegatives: 1,
          precision: 5 / 7,
          recall: 5 / 6,
        }),
        rule('R015', {
          truePositives: 2,
          falseNegatives: 1,
          precision: 1,
          recall: 2 / 3,
        }),
      ],
    })

    expect(report.slice(0, 5)).toEqual([
      'Cases: 50',
      '',
      'Rule   TP  FP  FN  Precision  Recall',
      'R001    5   2   1        71%      83%',
      'R015    2   0   1       100%      67%',
    ])
  })

  it.each<[string, Partial<RuleScore>, string]>([
    ['both null', {}, 'R002    0   0   0          -        -'],
    ['precision null', { falseNegatives: 1, recall: 0 }, 'R002    0   0   1          -       0%'],
    ['recall null', { falsePositives: 1, precision: 0 }, 'R002    0   1   0         0%        -'],
  ])("prints '-' when %s", (_, overrides, expected) => {
    expect(lines({ ...EMPTY, rules: [rule('R002', overrides)] })).toContain(expected)
  })

  it('lists false alarms, misses and clean cases with alarms, each with its count', () => {
    const report = formatReport({
      ...EMPTY,
      caseCount: 3,
      falseAlarms: [
        { caseId: 'sha1-etag', ruleId: 'R012' },
        { caseId: 'clean-password-message', ruleId: 'R007' },
      ],
      misses: [{ caseId: 'bare-location-assignment', ruleId: 'R015' }],
      cleanCasesWithAlarms: ['clean-password-message'],
    })

    expect(report).toContain(
      [
        'False alarms (flagged, not expected): 2',
        '  R012  sha1-etag',
        '  R007  clean-password-message',
        '',
        'Misses (expected, not flagged): 1',
        '  R015  bare-location-assignment',
        '',
        'Clean cases with any alarm: 1',
        '  clean-password-message',
        '',
      ].join('\n'),
    )
  })

  it('prints a count of 0 and no entries for empty lists', () => {
    const report = lines(EMPTY)

    expect(report).toContain('False alarms (flagged, not expected): 0')
    expect(report).toContain('Misses (expected, not flagged): 0')
    expect(report).toContain('Clean cases with any alarm: 0')
    expect(report.filter((line) => line.startsWith('  '))).toEqual([])
  })
})
