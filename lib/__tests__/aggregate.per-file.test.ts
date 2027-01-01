/**
 * The summary counts each rule once per file (S7.2-T17, D28): totalFindings, severityCounts and
 * ruleCounts[].count. A rule with more findings than files also has `findingCount`; review size
 * adds nothing (S8-C19). aggregate.findings keeps every finding, and the per-file severities are
 * unchanged.
 */
import { describe, expect, it } from 'vitest'
import { buildAnalysis } from '@/app/components/__tests__/report-fixtures'
import { analyzeDiff } from '@/lib/diff/core'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'
import { patchLines } from './fixtures/diff'
import { sized } from './fixtures/review-size'
import { file } from './fixtures/rules'

const CHECK = "-if (!user.hasPermission('admin')) return"

/** A file with `count` removed checks, 10 old lines apart so each is its own finding. */
const removedChecks = (filename: string, count: number) => {
  const lines = Array.from({ length: count }, () => [CHECK, ...Array(9).fill(' x')]).flat()
  return file({ filename, patch: patchLines(`@@ -1,${lines.length} +1,0 @@`, ...lines) })
}

const evalCall = (filename: string) =>
  file({ filename, patch: patchLines('@@ -1 +1 @@', '+eval(code);') })

const ruleCount = (aggregate: ReturnType<typeof analyzeDiff>['aggregate'], ruleId: string) =>
  aggregate.ruleCounts.find((r) => r.ruleId === ruleId)

describe('aggregate: each rule once per file (S7.2-T17)', () => {
  const { aggregate } = analyzeDiff([
    removedChecks('src/a.ts', 3),
    removedChecks('src/b.ts', 4),
    removedChecks('src/c.ts', 1),
    evalCall('src/a.ts'),
    evalCall('src/d.ts'),
  ])

  it('keeps every finding in aggregate.findings', () => {
    expect(aggregate.findings.filter((f) => f.ruleId === 'R02')).toHaveLength(8)
    expect(aggregate.findings.filter((f) => f.ruleId === 'R10')).toHaveLength(2)
  })

  it('counts a rule once per file, with findingCount when it has more findings than files', () => {
    expect(ruleCount(aggregate, 'R02')).toMatchObject({ count: 3, findingCount: 8 })
  })

  it('leaves findingCount out when the rule has one finding per file', () => {
    expect(ruleCount(aggregate, 'R10')?.count).toBe(2)
    expect(ruleCount(aggregate, 'R10')).not.toHaveProperty('findingCount')
  })

  it('counts totalFindings and severityCounts the same way', () => {
    expect(aggregate.totalFindings).toBe(5)
    expect(aggregate.severityCounts).toEqual({ low: 0, medium: 0, high: 5, critical: 0 })
  })

  it('keeps the per-file and overall severities', () => {
    expect(aggregate.fileSeverity).toEqual({
      'src/a.ts': 'high',
      'src/b.ts': 'high',
      'src/c.ts': 'high',
      'src/d.ts': 'high',
    })
    expect(aggregate.fileSeverityCounts.high).toBe(4)
    expect(aggregate.overallSeverity).toBe('high')
  })

  it('counts two rules in the same file apart', () => {
    const { aggregate: one } = analyzeDiff([removedChecks('src/a.ts', 2), evalCall('src/a.ts')])

    expect(one.totalFindings).toBe(2)
    expect(one.severityCounts.high).toBe(2)
  })

  it('counts the same filename in different folders as different files', () => {
    const { aggregate: two } = analyzeDiff([
      removedChecks('src/a/index.ts', 2),
      removedChecks('src/b/index.ts', 2),
    ])

    expect(ruleCount(two, 'R02')).toMatchObject({ count: 2, findingCount: 4 })
  })
})

// Size is its own tile, not a finding (S8-C19): a very large PR adds nothing to the counts.
describe('aggregate: review size alongside per-file counts', () => {
  const { aggregate } = analyzeDiff([removedChecks('src/a.ts', 3), sized('src/big.ts', 450)])

  it('lists only the file rules', () => {
    expect(aggregate.ruleCounts.map((rule) => rule.ruleId)).toEqual(['R02'])
  })

  it('leaves size out of totalFindings and severityCounts', () => {
    expect(aggregate.totalFindings).toBe(1)
    expect(aggregate.severityCounts.high).toBe(1)
  })
})

describe('prAnalysisResponseSchema: ruleCounts[].findingCount', () => {
  const withRuleCounts = (ruleCounts: unknown[]) => {
    const r = buildAnalysis([removedChecks('src/a.ts', 2)])
    return { ...r, analysis: { ...r.analysis, aggregate: { ...r.analysis.aggregate, ruleCounts } } }
  }
  const entry = { ruleId: 'R02', condition: 'c', severity: 'high', count: 1 }
  const parses = (value: unknown) => prAnalysisResponseSchema.safeParse(value).success

  it('passes an engine response with findingCount through unchanged', () => {
    const r = buildAnalysis([removedChecks('src/a.ts', 2)])
    const parsed = prAnalysisResponseSchema.parse(r)

    expect(parsed.analysis.aggregate.ruleCounts).toEqual(r.analysis.aggregate.ruleCounts)
    expect(parsed.analysis.aggregate.ruleCounts[0]).toMatchObject({ count: 1, findingCount: 2 })
  })

  it('accepts an entry with or without findingCount', () => {
    expect(parses(withRuleCounts([entry]))).toBe(true)
    expect(parses(withRuleCounts([{ ...entry, findingCount: 4 }]))).toBe(true)
  })

  it.each([
    ['negative', -1],
    ['fractional', 1.5],
    ['a string', '4'],
  ])('rejects a findingCount that is %s', (_, findingCount) => {
    expect(parses(withRuleCounts([{ ...entry, findingCount }]))).toBe(false)
  })
})
