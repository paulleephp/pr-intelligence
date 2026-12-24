/**
 * scripts/ai-eval/part2/selection.ts (the user, 2026-12-24): --skip and --limit pick the PRs a run
 * sends, and a --skip run's lines replace only its own cases' lines in the run's file.
 */
import { describe, expect, it } from 'vitest'
import { checkSelection, mergeRecords, select } from '../selection'
import type { RunRecord } from '../types'

const ITEMS = ['a', 'b', 'c', 'd', 'e']

const record = (n: number, verdict: 'confirmed' | 'likely-harmless' = 'confirmed') =>
  ({
    n,
    source: 'hand-written',
    ruleId: 'R016',
    context: 5,
    label: 'confirmed',
    verdict: 'error',
    explanation: verdict,
    scores: {},
  }) satisfies RunRecord

describe('select', () => {
  it.each([
    [undefined, undefined, ['a', 'b', 'c', 'd', 'e']],
    [2, undefined, ['a', 'b']],
    [undefined, 3, ['d', 'e']],
    [2, 1, ['b', 'c']],
    [3, 4, ['e']],
    [2, 5, []],
  ])('--limit %s --skip %s sends %j', (limit, skip, expected) => {
    expect(select(ITEMS, limit, skip)).toEqual(expected)
  })
})

describe('checkSelection', () => {
  it.each([0, -1, 1.5, Number.NaN])('refuses --limit %s', (limit) => {
    expect(() => checkSelection(limit)).toThrow('Pass --limit')
  })

  it.each([-1, 1.5, Number.NaN])('refuses --skip %s', (skip) => {
    expect(() => checkSelection(undefined, skip)).toThrow('Pass --skip')
  })

  it('takes --skip 0 and no arguments', () => {
    expect(() => checkSelection(undefined, 0)).not.toThrow()
    expect(() => checkSelection()).not.toThrow()
  })
})

describe('mergeRecords', () => {
  it('keeps the earlier lines of cases not sent again, replaces the rest, in case order', () => {
    const earlier = [record(1), record(2), record(5)]
    const fresh = [record(4, 'likely-harmless'), record(2, 'likely-harmless')]

    expect(mergeRecords(earlier, fresh).map((r) => [r.n, r.explanation])).toEqual([
      [1, 'confirmed'],
      [2, 'likely-harmless'],
      [4, 'likely-harmless'],
      [5, 'confirmed'],
    ])
  })

  it('is just the new lines when there were none before', () => {
    expect(mergeRecords([], [record(3)])).toEqual([record(3)])
  })
})
