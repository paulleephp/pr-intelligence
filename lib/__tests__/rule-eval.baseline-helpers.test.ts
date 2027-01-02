/**
 * lib/rule-eval/baseline.ts on tiny inline cases: the deviations, sorted; the new baseline, which
 * keeps `why` notes only for deviations that still happen; and the file text, one entry per line.
 * The CI check on the real cases: rule-eval.baseline.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { findDeviations, formatBaseline, toBaseline, updatedBaseline } from '../rule-eval/baseline'
import { ruleEvalBaselineSchema } from '../schemas/rule-eval'
import { PRFileStatus } from '../shared/file-status'
import type { RuleEvalBaseline } from '../types/rule-eval/baseline'
import type { EvalCase } from '../types/rule-eval/score'

const REDIRECT = '  window.location.href = next'
const SAFE_REDIRECT = "  window.location.href = '/dashboard'"

const getCase = (id: string, expected: string[], added: string): EvalCase => ({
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

// Two false alarms (flagged, not labelled) and two misses (labelled, not flagged), each pair out
// of order.
const CASES = [
  getCase('z-flagged', [], REDIRECT),
  getCase('a-flagged', [], REDIRECT),
  getCase('m-missed', ['R09', 'R01'], SAFE_REDIRECT),
  getCase('clean', [], SAFE_REDIRECT),
]

const DEVIATIONS = findDeviations(CASES)

describe('findDeviations', () => {
  it('lists false alarms and misses, sorted by case, then rule', () => {
    expect(DEVIATIONS).toEqual({
      falseAlarms: [
        { caseId: 'a-flagged', ruleId: 'R09' },
        { caseId: 'z-flagged', ruleId: 'R09' },
      ],
      misses: [
        { caseId: 'm-missed', ruleId: 'R01' },
        { caseId: 'm-missed', ruleId: 'R09' },
      ],
    })
  })

  it('finds none when every case is flagged as labelled', () => {
    const exact = [getCase('redirect', ['R09'], REDIRECT), getCase('clean', [], SAFE_REDIRECT)]

    expect(findDeviations(exact)).toEqual({ falseAlarms: [], misses: [] })
  })
})

describe('toBaseline', () => {
  const previous: RuleEvalBaseline = {
    falseAlarms: [{ caseId: 'fixed', ruleId: 'R09', why: 'gone now' }],
    misses: [{ caseId: 'm-missed', ruleId: 'R01', why: 'on purpose' }],
  }

  it('keeps the note of a deviation that still happens', () => {
    expect(toBaseline(DEVIATIONS, previous).misses).toEqual([
      { caseId: 'm-missed', ruleId: 'R01', why: 'on purpose' },
      { caseId: 'm-missed', ruleId: 'R09' },
    ])
  })

  it('drops an entry that no longer happens, note and all', () => {
    const falseAlarmCases = toBaseline(DEVIATIONS, previous).falseAlarms.map(({ caseId }) => caseId)

    expect(falseAlarmCases).toEqual(['a-flagged', 'z-flagged'])
  })

  it(`doesn't move a note to the other list`, () => {
    const swapped = { falseAlarms: previous.misses, misses: previous.falseAlarms }

    expect(toBaseline(DEVIATIONS, swapped).misses[0]).toEqual({ caseId: 'm-missed', ruleId: 'R01' })
  })
})

describe('formatBaseline', () => {
  const baseline = toBaseline(DEVIATIONS, {
    falseAlarms: [],
    misses: [{ caseId: 'm-missed', ruleId: 'R01', why: 'on purpose' }],
  })

  it('writes one entry per line', () => {
    expect(formatBaseline(baseline)).toBe(
      [
        '{',
        '  "falseAlarms": [',
        '    { "caseId": "a-flagged", "ruleId": "R09" },',
        '    { "caseId": "z-flagged", "ruleId": "R09" }',
        '  ],',
        '  "misses": [',
        '    { "caseId": "m-missed", "ruleId": "R01", "why": "on purpose" },',
        '    { "caseId": "m-missed", "ruleId": "R09" }',
        '  ]',
        '}',
        '',
      ].join('\n'),
    )
  })

  it('writes an empty list on one line', () => {
    const empty = formatBaseline({ falseAlarms: [], misses: [] })

    expect(empty).toBe('{\n  "falseAlarms": [],\n  "misses": []\n}\n')
  })

  it('reads back as the same baseline', () => {
    const text = formatBaseline(baseline)

    expect(ruleEvalBaselineSchema.parse(JSON.parse(text))).toEqual(baseline)
  })

  it('escapes a note with quotes in it', () => {
    const quoted = { falseAlarms: [{ caseId: 'a', ruleId: 'R09', why: `says "no"` }], misses: [] }
    const text = formatBaseline(quoted)

    expect(JSON.parse(text)).toEqual(quoted)
  })
})

describe('updatedBaseline', () => {
  it('starts from an empty baseline when there is no file yet', () => {
    const text = updatedBaseline(CASES, undefined)

    expect(text).toBe(formatBaseline(toBaseline(DEVIATIONS, { falseAlarms: [], misses: [] })))
  })

  it('throws on a case file that does not parse', () => {
    const noFiles = { ...getCase('bad', [], REDIRECT), files: [] }

    expect(() => updatedBaseline([noFiles], undefined)).toThrow()
  })

  it('throws on a baseline that does not parse', () => {
    const noRule = { falseAlarms: [{ caseId: 'a' }], misses: [] }

    expect(() => updatedBaseline(CASES, noRule)).toThrow()
  })
})
