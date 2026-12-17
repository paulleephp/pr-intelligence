/**
 * The landing page's sample data (S6-T11, D9, landing/samples.ts): three made-up results, High,
 * Critical and no findings, whose counts add up like a real analysis.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type { SampleWithFindings, SeverityCountMap } from '@/types/ui/report'
import { SEVERITY_ORDER } from '../_lib/severity'
import { SAMPLES } from '../landing/samples'

const sum = (counts: SeverityCountMap) =>
  Object.values(counts).reduce((total: number, n) => total + (n ?? 0), 0)
const highest = (counts: SeverityCountMap) =>
  SEVERITY_ORDER.find((level) => (counts[level] ?? 0) > 0) as PatternSeverity
const withFindings = SAMPLES.filter((s): s is SampleWithFindings => s.kind === 'findings')

describe('SAMPLES', () => {
  it('has three samples: High, Critical, then no findings', () => {
    expect(SAMPLES.map((s) => s.dotLabel)).toEqual(['High risk', 'Critical risk', 'No risks'])
    expect(SAMPLES.map((s) => s.kind)).toEqual(['findings', 'findings', 'no-findings'])
    expect(new Set(SAMPLES.map((s) => s.title)).size).toBe(3)
  })

  // The legend counts the landing page shows (S7-T34: moved from the e2e specs).
  it.each([
    ['Add password reset by email', { critical: 0, high: 1, medium: 0, low: 2 }],
    ['Add checkout payments', { critical: 1, high: 2, medium: 0, low: 0 }],
  ])('%s has its findings per level', (title, counts) => {
    expect(withFindings.find((sample) => sample.title === title)?.severityCounts).toEqual(counts)
  })

  // Recounted for S7-T22 and S7-T25: 3 findings in 8 files, and 3 in 9. Each also has 2 Not
  // scanned files (a migration and package.json), which are in no bar.
  it.each([
    [0, 3, 6],
    [1, 3, 7],
  ])('sample %i has %i findings, and %i files in the bars', (index, findings, files) => {
    const sample = withFindings[index]

    expect(sum(sample.severityCounts)).toBe(findings)
    expect(sum(sample.filesBySeverity)).toBe(files)
  })

  it.each(withFindings.map((s) => [s.title, s]))(
    '%s: the overall risk is its highest finding',
    (_, sample) => {
      expect(sample.overallSeverity).toBe(highest(sample.severityCounts))
      expect(highest(sample.filesBySeverity)).toBe(sample.overallSeverity)
    },
  )

  // A file's severity is its highest finding, so each level has no more files than findings,
  // and every flagged file has at least one finding.
  it.each(withFindings.map((s) => [s.title, s]))(
    '%s: files per level fit the findings',
    (_, sample) => {
      for (const level of SEVERITY_ORDER) {
        expect(sample.filesBySeverity[level] ?? 0).toBeLessThanOrEqual(
          sample.severityCounts[level] ?? 0,
        )
      }
      const flagged = sum(sample.filesBySeverity) - (sample.filesBySeverity.none ?? 0)
      expect(flagged).toBeGreaterThan(0)
      expect(flagged).toBeLessThanOrEqual(sum(sample.severityCounts))
    },
  )

  it('gives the no-findings sample changed files and lines', () => {
    const sample = SAMPLES[2]
    if (sample.kind !== 'no-findings') throw new Error('expected the no-findings sample')

    expect(sample.filesChanged).toBe(3)
    expect(sample.linesChanged).toBe(7)
  })

  it("doesn't import from the test fixtures", () => {
    const source = readFileSync(join(__dirname, '../landing/samples.ts'), 'utf8')

    expect(source).not.toMatch(/__tests__|fixtures/)
  })
})
