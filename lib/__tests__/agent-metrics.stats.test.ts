/** lib/agent-metrics/stats.ts (E2, #182): distribution, emptyTokens and addTokens. */
import { describe, expect, it } from 'vitest'
import { addTokens, distribution, emptyTokens } from '../agent-metrics/stats'
import { tokens } from './agent-metrics-fixtures'

describe('distribution', () => {
  it('gives all nulls for an empty list', () => {
    expect(distribution([])).toEqual({ median: null, p90: null, mean: null })
  })

  it.each<[string, number[], number, number, number]>([
    ['one value', [7], 7, 7, 7],
    ['an odd count, unsorted', [30, 10, 20], 20, 30, 20],
    ['an even count: median averages the middle two', [4, 1, 3, 2], 2.5, 4, 2.5],
    ['ten values: p90 is the 9th by nearest rank', [10, 1, 9, 2, 8, 3, 7, 4, 6, 5], 5.5, 9, 5.5],
    ['eleven values: p90 is the 10th', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 100], 6, 10, 155 / 11],
  ])('%s', (_, values, median, p90, mean) => {
    expect(distribution(values)).toEqual({ median, p90, mean })
  })

  it('does not reorder the input', () => {
    const values = [3, 1, 2]
    distribution(values)

    expect(values).toEqual([3, 1, 2])
  })
})

describe('tokens', () => {
  it('starts from all zeros', () => {
    expect(emptyTokens()).toEqual(tokens())
  })

  it('gives a fresh object each time', () => {
    expect(emptyTokens()).not.toBe(emptyTokens())
  })

  it('adds each count without changing either input', () => {
    const a = tokens({ input: 1, output: 2, cacheRead: 3, cacheWrite: 4, thinking: 5 })
    const b = tokens({ input: 10, output: 20, cacheRead: 30, cacheWrite: 40, thinking: 50 })

    expect(addTokens(a, b)).toEqual(
      tokens({ input: 11, output: 22, cacheRead: 33, cacheWrite: 44, thinking: 55 }),
    )
    expect(a.input).toBe(1)
    expect(b.input).toBe(10)
  })
})
