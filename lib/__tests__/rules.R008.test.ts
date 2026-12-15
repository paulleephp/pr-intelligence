/**
 * R008 - review size (S7-T26): one finding for the whole PR from its counted JS/TS lines (user's
 * bands, 2026-12-12): under 100, none; 100–199 low; 200–400 medium; over 400 high. It counts in
 * the totals, the rule counts and the overall severity, but no file carries it. What counts:
 * review-size.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { sized } from './fixtures/review-size'

const aggregateOf = (...lines: number[]) =>
  analyzeDiff(lines.map((count, i) => sized(`src/file-${i}.ts`, count))).aggregate

const r008 = (aggregate: ReturnType<typeof aggregateOf>) =>
  aggregate.ruleCounts.find((rule) => rule.ruleId === 'R008')

describe('R008 - review size', () => {
  it.each([
    [99, null],
    [100, 'low'],
    [199, 'low'],
    [200, 'medium'],
    [400, 'medium'],
    [401, 'high'],
  ] as const)('with %i counted lines, severity %s', (lines, severity) => {
    const analysis = analyzeDiff([sized('src/big.ts', lines)])

    expect(analysis.reviewSize).toEqual({ lines, severity })
    expect(r008(analysis.aggregate)?.severity ?? null).toBe(severity)
  })

  it('adds up the lines of every counted file', () => {
    expect(r008(aggregateOf(60, 40))).toEqual({
      ruleId: 'R008',
      condition: 'Review size',
      severity: 'low',
      count: 1,
    })
  })

  it('counts in ruleCounts, totalFindings, severityCounts and the overall severity', () => {
    const aggregate = aggregateOf(401)

    expect(aggregate.ruleCounts.map((rule) => rule.ruleId)).toEqual(['R008'])
    expect(aggregate.totalFindings).toBe(1)
    expect(aggregate.severityCounts).toEqual({ critical: 0, high: 1, medium: 0, low: 0 })
    expect(aggregate.overallSeverity).toBe('high')
  })

  it("isn't in findings or the per-file severities, since no file carries it", () => {
    const aggregate = aggregateOf(250)

    expect(aggregate.findings.map((finding) => finding.ruleId)).not.toContain('R008')
    expect(aggregate.findings).toEqual([])
    expect(aggregate.fileSeverityCounts).toEqual(
      analyzeDiff([sized('src/small.ts', 1)]).aggregate.fileSeverityCounts,
    )
  })

  it('has no finding, and no rule count, under 100 lines', () => {
    const aggregate = aggregateOf(50, 49)

    expect(r008(aggregate)).toBeUndefined()
    expect(aggregate.totalFindings).toBe(0)
  })
})
