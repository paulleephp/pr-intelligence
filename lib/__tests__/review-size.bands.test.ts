/**
 * Review size (S8-C19, D35): the PR's counted JS/TS lines and their band, shown on its own tile
 * and not as a risk (the user, 2026-12-30). Bands from the user's thresholds (2026-12-12): 1–99
 * small, 100–199 medium, 200–400 large, over 400 very large; 0 lines has no band. Size is never
 * a finding: it doesn't change the overall severity, the counts or the rule list. What counts:
 * review-size.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { prFiles } from './fixtures/diff'
import { sized } from './fixtures/review-size'

const getAnalysis = (...lines: number[]) =>
  analyzeDiff(lines.map((count, i) => sized(`src/file-${i}.ts`, count)))

describe('review size bands', () => {
  it.each([
    [0, null],
    [1, 'small'],
    [99, 'small'],
    [100, 'medium'],
    [199, 'medium'],
    [200, 'large'],
    [400, 'large'],
    [401, 'very-large'],
  ] as const)('gives %i counted lines the band %s', (lines, band) => {
    expect(getAnalysis(lines).reviewSize).toEqual({ lines, band })
  })

  it('adds up the lines of every counted file', () => {
    expect(getAnalysis(60, 40).reviewSize).toEqual({ lines: 100, band: 'medium' })
  })
})

describe('review size is not a risk', () => {
  it('gives a 950-line PR with no findings no overall risk, and a very large size', () => {
    const { aggregate, reviewSize } = getAnalysis(950)

    expect(reviewSize).toEqual({ lines: 950, band: 'very-large' })
    expect(aggregate.overallSeverity).toBeNull()
    expect(aggregate.totalFindings).toBe(0)
    expect(aggregate.ruleCounts).toEqual([])
    expect(aggregate.severityCounts).toEqual({ critical: 0, high: 0, medium: 0, low: 0 })
    expect(aggregate.findings).toEqual([])
  })

  it.each([1, 150, 250, 950])('leaves the aggregate as for an empty PR at %i lines', (lines) => {
    expect(getAnalysis(lines).aggregate).toEqual(analyzeDiff([]).aggregate)
  })

  it.each([1, 150, 250, 950])("doesn't change a finding's badge or counts at %i lines", (lines) => {
    const withSize = analyzeDiff([prFiles.tokenAdded, sized('src/big.ts', lines)])
    const withoutSize = analyzeDiff([prFiles.tokenAdded, sized('src/big.ts', 0)])

    expect(withSize.reviewSize.band).not.toBeNull()
    expect(withSize.aggregate).toEqual(withoutSize.aggregate)
  })
})
