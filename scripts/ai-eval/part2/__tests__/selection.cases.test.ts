/**
 * scripts/ai-eval/part2/selection.ts (the user, 2026-12-25): --cases sends only the PRs holding
 * those findings, each PR whole, and comes on its own. A finding no PR sends stops the run.
 */
import { describe, expect, it } from 'vitest'
import type { PrBatch } from '../batches'
import { checkSelection, selectCases } from '../selection'

const batch = (pr: string, sent: number[], omitted: number[] = []) =>
  ({
    pr,
    sent: sent.map((n) => ({ metadata: { n } })),
    omitted: omitted.map((n) => ({ metadata: { n } })),
  }) as unknown as PrBatch

const BATCHES = [batch('a', [1, 31, 32], [35]), batch('b', [2]), batch('c', [3]), batch('d', [4])]

describe('selectCases', () => {
  it('sends each PR holding a picked finding, whole, in set order', () => {
    expect(selectCases(BATCHES, [3, 1]).map((b) => b.pr)).toEqual(['a', 'c'])
  })

  it('sends a PR once when several of its findings are picked', () => {
    expect(selectCases(BATCHES, [1, 32])).toEqual([BATCHES[0]])
  })

  it('refuses a finding left out by the cap or not in the set', () => {
    expect(() => selectCases(BATCHES, [1, 35, 99])).toThrow('No PR sends #35, #99.')
  })
})

describe('checkSelection with --cases', () => {
  it('takes finding numbers on their own', () => {
    expect(() => checkSelection(undefined, undefined, [1, 3, 23])).not.toThrow()
  })

  it.each([
    [2, undefined],
    [undefined, 0],
  ])('refuses --cases with --limit %s --skip %s', (limit, skip) => {
    expect(() => checkSelection(limit, skip, [1])).toThrow('Pass --cases on its own')
  })

  it.each([[[]], [[0]], [[1.5]], [[Number.NaN]]])('refuses --cases %j', (cases) => {
    expect(() => checkSelection(undefined, undefined, cases)).toThrow(
      'Pass --cases as finding numbers',
    )
  })
})
