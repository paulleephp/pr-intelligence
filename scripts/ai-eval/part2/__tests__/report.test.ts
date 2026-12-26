/**
 * scripts/ai-eval/part2/report.ts (S7-T16 Part 2): the numbers the write-up quotes, worked out from
 * fake run records. Accuracy counts only verdicts that take a side; unclear, refusals, invalid
 * output and errors are counted apart. Usage is per answered call; an error has no usage.
 */
import { describe, expect, it } from 'vitest'
import { compare, summarizeRun } from '../report'
import type { RunRecord, Verdict } from '../types'

const PR = 'https://github.com/o/r/pull/'

/**
 * An answered case: 1,000 input, 200 cache-write, 300 cache-read and 500 output tokens, $0.014,
 * 2 s. Each case is its own call unless `call` says otherwise.
 */
const answer = (
  n: number,
  verdict: RunRecord['verdict'],
  label: Verdict,
  extra: Partial<RunRecord> = {},
): RunRecord =>
  ({
    n,
    source: `${PR}1`,
    ruleId: 'R007',
    context: 5,
    label,
    scores: {},
    verdict,
    call: `call-${n}`,
    servedBy: 'claude-opus-5-5',
    inputTokens: 1_000,
    cacheCreationInputTokens: 200,
    cacheReadInputTokens: 300,
    outputTokens: 500,
    costUsd: 0.014,
    durationMs: 2_000,
    ...extra,
  }) as RunRecord

const failed = (n: number, label: Verdict = 'confirmed'): RunRecord => ({
  n,
  source: `${PR}1`,
  ruleId: 'R007',
  context: 5,
  label,
  scores: {},
  verdict: 'error',
  explanation: 'timeout',
})

describe('summarizeRun', () => {
  // 2 right of 3 answers; unclear, refusal, invalid and error are left out of accuracy.
  const RUN = [
    answer(1, 'confirmed', 'confirmed'),
    answer(2, 'likely-harmless', 'likely-harmless'),
    answer(3, 'likely-harmless', 'confirmed'),
    answer(4, 'unclear-from-diff', 'confirmed'),
    answer(5, 'refusal', 'confirmed'),
    answer(6, 'invalid', 'confirmed'),
    failed(7),
  ]

  it('counts accuracy on answered verdicts only, not unclear, refusals, invalid or errors', () => {
    expect(summarizeRun(RUN)).toMatchObject({
      cases: 7,
      context: 5,
      answered: 3,
      accuracy: 0.667,
      unclearRate: 0.143,
      refusals: 1,
      invalid: 1,
      errors: 1,
    })
  })

  it('does not count an unclear verdict as right, even when the label is unclear', () => {
    const run = [
      answer(1, 'unclear-from-diff', 'unclear-from-diff'),
      answer(2, 'confirmed', 'confirmed'),
    ]

    expect(summarizeRun(run)).toMatchObject({ answered: 1, accuracy: 1, unclearRate: 0.5 })
  })

  it('gives the prompt version that answered, prompt 5 for records without one', () => {
    expect(summarizeRun(RUN).promptVersion).toBe('5')
    expect(
      summarizeRun([answer(1, 'confirmed', 'confirmed', { promptVersion: '6' })]).promptVersion,
    ).toBe('6')
  })

  // S7.2-T19 dropped snippet-only accuracy; its replacement is open.
  it('has no snippet-only accuracy', () => {
    expect(summarizeRun([answer(1, 'confirmed', 'confirmed')])).not.toHaveProperty(
      'accuracySnippetOnly',
    )
  })

  it('gives accuracy per rule, sorted by rule', () => {
    const run = [
      answer(1, 'confirmed', 'confirmed', { ruleId: 'R016' }),
      answer(2, 'likely-harmless', 'confirmed', { ruleId: 'R016' }),
      answer(3, 'worse-than-rule', 'worse-than-rule', { ruleId: 'R002' }),
      answer(4, 'unclear-from-diff', 'confirmed', { ruleId: 'R009' }),
    ]
    const { accuracyByRule } = summarizeRun(run)

    expect(Object.keys(accuracyByRule)).toEqual(['R002', 'R009', 'R016'])
    expect(accuracyByRule).toEqual({
      R002: { answered: 1, accuracy: 1 },
      R009: { answered: 0, accuracy: 0 },
      R016: { answered: 2, accuracy: 0.5 },
    })
  })

  it('lists every likely-harmless verdict on a confirmed or worse-than-rule label', () => {
    const run = [
      answer(1, 'likely-harmless', 'confirmed', { ruleId: 'R016' }),
      answer(2, 'likely-harmless', 'worse-than-rule', { source: 'hand-written' }),
      answer(3, 'likely-harmless', 'likely-harmless'),
      answer(4, 'likely-harmless', 'unclear-from-diff'),
      answer(5, 'unclear-from-diff', 'confirmed'),
    ]

    expect(summarizeRun(run).confidentlyWrong).toEqual([
      { n: 1, source: `${PR}1`, ruleId: 'R016' },
      { n: 2, source: 'hand-written', ruleId: 'R007' },
    ])
  })

  it('adds the ratings only when given', () => {
    const ratings = { useful: 2, 'partly-useful': 3, obvious: 1, wrong: 0 }

    expect(summarizeRun(RUN)).not.toHaveProperty('ratings')
    expect(summarizeRun(RUN, ratings).ratings).toEqual(ratings)
  })

  describe('usage', () => {
    // One call per PR since S7.2-T19. Cost is Claude Code's costUsd as given; tokens include
    // the cache tokens.
    it('averages tokens, cost and time per answered call, leaving errors out', () => {
      const run = [
        answer(1, 'confirmed', 'confirmed', { durationMs: 1_000 }),
        answer(2, 'refusal', 'confirmed', {
          durationMs: 3_000,
          inputTokens: 3_000,
          cacheCreationInputTokens: 600,
          cacheReadInputTokens: 900,
          outputTokens: 1_500,
          costUsd: 0.042,
        }),
        failed(3),
      ]

      expect(summarizeRun(run).usage).toEqual({
        perPr: {
          calls: 2,
          averageInputTokens: 2_000,
          averageCacheCreationInputTokens: 400,
          averageCacheReadInputTokens: 600,
          averageOutputTokens: 1_000,
          averageTokens: 4_000,
          averageCost: 0.028,
        },
        totalCost: 0.06,
        averageMsPerCall: 2_000,
        maxMsPerCall: 3_000,
      })
    })

    it("counts a call once, though each of its PR's findings carries it", () => {
      const run = [
        answer(1, 'confirmed', 'confirmed', { call: 'pr-1' }),
        answer(2, 'confirmed', 'confirmed', { call: 'pr-1' }),
        answer(3, 'confirmed', 'confirmed', { call: 'pr-2' }),
      ]

      expect(summarizeRun(run).usage).toMatchObject({
        perPr: { calls: 2, averageTokens: 2_000, averageCost: 0.014 },
        totalCost: 0.03,
      })
    })

    it('gives zeros, not NaN, for a run of errors only or no records', () => {
      for (const run of [[failed(1)], []]) {
        const summary = summarizeRun(run)

        expect(JSON.stringify(summary)).not.toContain('null')
        expect(summary.usage).toMatchObject({ totalCost: 0, averageMsPerCall: 0, maxMsPerCall: 0 })
        expect(summary.accuracy).toBe(0)
      }
    })
  })
})

describe('compare', () => {
  it('gives the share of cases with the same verdict and lists those that differ', () => {
    const first = [
      answer(1, 'confirmed', 'confirmed'),
      answer(2, 'confirmed', 'confirmed'),
      answer(3, 'unclear-from-diff', 'confirmed', { ruleId: 'R016' }),
      failed(4),
    ]
    const second = [
      failed(4),
      answer(3, 'likely-harmless', 'confirmed', { ruleId: 'R016' }),
      answer(2, 'confirmed', 'confirmed'),
      answer(1, 'confirmed', 'confirmed'),
    ]

    expect(compare(first, second)).toEqual({
      runs: [1, 3],
      sameVerdict: 0.75,
      differ: [
        {
          n: 3,
          source: `${PR}1`,
          ruleId: 'R016',
          first: 'unclear-from-diff',
          second: 'likely-harmless',
        },
      ],
    })
  })

  it('counts a case missing from the second run as differing', () => {
    const result = compare([answer(1, 'confirmed', 'confirmed')], [])

    expect(result.sameVerdict).toBe(0)
    expect(result.differ).toEqual([
      { n: 1, source: `${PR}1`, ruleId: 'R007', first: 'confirmed', second: undefined },
    ])
  })

  it('gives 0, not NaN, for two empty runs', () => {
    expect(compare([], [])).toEqual({ runs: [1, 3], sameVerdict: 0, differ: [] })
  })

  it('flags two runs answered by different prompts', () => {
    const first = [answer(1, 'confirmed', 'confirmed')]
    const second = [answer(1, 'confirmed', 'confirmed', { promptVersion: '6' })]

    expect(compare(first, second).differentPrompts).toEqual(['5', '6'])
  })

  it('names the pair of runs it is given', () => {
    expect(compare([], [], [3, 4]).runs).toEqual([3, 4])
  })

  it("doesn't flag runs answered by the same prompt", () => {
    const run = [answer(1, 'confirmed', 'confirmed', { promptVersion: '6' })]

    expect(compare(run, run)).not.toHaveProperty('differentPrompts')
  })
})
