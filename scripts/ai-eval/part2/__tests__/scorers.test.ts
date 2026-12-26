/**
 * scripts/ai-eval/part2/scorers.ts (S7-T16 Part 2): the automatic scores per case, and
 * human-review.ts ratingOf, which reads the user's rating back from Braintrust's rows.
 */
import { describe, expect, it } from 'vitest'
import { type ExperimentRow, ratingOf } from '../human-review'
import { accuracy, appliedScores, confidentWrong, SCORERS } from '../scorers'
import type { CaseOutput, Verdict } from '../types'

const output = (verdict: CaseOutput['verdict']): CaseOutput => ({
  verdict,
  call: 'pr',
  servedBy: 'claude-opus-5-5',
  inputTokens: 1,
  cacheCreationInputTokens: 0,
  cacheReadInputTokens: 0,
  outputTokens: 1,
  costUsd: 0,
  durationMs: 1,
})
const args = (verdict: CaseOutput['verdict'], label: Verdict) => ({
  output: output(verdict),
  expected: { label },
})

describe('scorers', () => {
  it('scores accuracy against the label', () => {
    expect(accuracy(args('confirmed', 'confirmed'))).toEqual({ name: 'accuracy', score: 1 })
    expect(accuracy(args('likely-harmless', 'confirmed'))).toEqual({ name: 'accuracy', score: 0 })
  })

  it.each(['refusal', 'invalid', 'error'] as const)('gives %s an accuracy of 0', (verdict) => {
    expect(accuracy(args(verdict, 'confirmed')).score).toBe(0)
  })

  describe('confidentWrong', () => {
    it.each(['confirmed', 'worse-than-rule'] as const)(
      'is 1 for "likely-harmless" on a %s label',
      (label) => {
        expect(confidentWrong(args('likely-harmless', label))).toEqual({
          name: 'confident_wrong',
          score: 1,
        })
      },
    )

    it.each([
      ['confirmed', 'confirmed'],
      ['unclear-from-diff', 'worse-than-rule'],
      ['refusal', 'confirmed'],
      ['worse-than-rule', 'confirmed'],
    ] as const)('is 0 for %s on a %s label', (verdict, label) => {
      expect(confidentWrong(args(verdict, label)).score).toBe(0)
    })

    it.each(['likely-harmless', 'unclear-from-diff'] as const)(
      'has no score (null) on a %s label, whatever the verdict',
      (label) => {
        expect(confidentWrong(args('likely-harmless', label)).score).toBeNull()
        expect(confidentWrong(args('confirmed', label)).score).toBeNull()
      },
    )
  })

  // S7.2-T19 dropped snippet-only accuracy; its replacement is open.
  it('runs the two scorers, by their export names', () => {
    expect(SCORERS.map((score) => score(args('confirmed', 'confirmed')).name)).toEqual([
      'accuracy',
      'confident_wrong',
    ])
  })

  it('leaves out the scores that do not apply, keeping zeros', () => {
    expect(appliedScores({ accuracy: 0, confident_wrong: null })).toEqual({ accuracy: 0 })
    expect(appliedScores({ confident_wrong: 0 })).toEqual({ confident_wrong: 0 })
    expect(appliedScores({})).toEqual({})
  })
})

describe('ratingOf', () => {
  const row = (rating: number | null | undefined, extra: ExperimentRow = {}): ExperimentRow => ({
    metadata: { n: 7 },
    scores: rating === undefined ? {} : { rating },
    ...extra,
  })

  it.each([
    [1, 'useful'],
    [0.67, 'partly-useful'],
    [0.33, 'obvious'],
    [0, 'wrong'],
  ] as const)('reads %s as %s', (value, rating) => {
    expect(ratingOf(row(value))).toEqual({ n: 7, rating })
  })

  // banh-mi's case: the task and scorer rows under a case carry its metadata too.
  it('skips a child span, even with a rating', () => {
    expect(ratingOf(row(1, { span_parents: ['root-span'] }))).toBeUndefined()
  })

  it('reads a top-level row with an empty span_parents list', () => {
    expect(ratingOf(row(1, { span_parents: [] }))).toEqual({ n: 7, rating: 'useful' })
  })

  it.each([
    ['no rating', row(undefined)],
    ['a null rating', row(null)],
    ['an unknown rating value', row(0.25)],
    ['the old three-level obvious value', row(0.5)],
    ['no scores', { metadata: { n: 7 } }],
    ['no metadata', { scores: { rating: 1 } }],
    ['no n in the metadata', { metadata: {}, scores: { rating: 1 } }],
    ['only other scores', { metadata: { n: 7 }, scores: { accuracy: 1 } }],
  ])('gives nothing for a row with %s', (_, value) => {
    expect(ratingOf(value)).toBeUndefined()
  })

  it('keeps case 0', () => {
    expect(ratingOf({ metadata: { n: 0 }, scores: { rating: 0 } })).toEqual({
      n: 0,
      rating: 'wrong',
    })
  })
})
