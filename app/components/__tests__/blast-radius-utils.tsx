/**
 * Shared helpers for the blast radius tests: BlastRadius.*.test.tsx and ModuleList.test.tsx.
 * BlastRadiusDetails is the <dl> of metrics; BlastRadiusSection is the whole card, with the
 * "Blast radius" heading, the overall level and Affected areas (D16, S7-T9).
 */
import { render, screen, within } from '@testing-library/react'
import type { BlastRadius } from '@/lib/types/diff/blast-radius'
import { BlastRadiusDetails, BlastRadiusSection } from '../BlastRadius'
import { buildAnalysis } from './report-fixtures'

/** A small, contained PR. Each test overrides only the part it checks. */
export const BASE_BLAST_RADIUS: BlastRadius = {
  level: 'contained',
  fileCount: { counted: 2, excluded: 0, level: 'contained' },
  spread: { modules: ['src/auth'], level: 'contained' },
  largestFile: { filename: 'src/auth/login.ts', lines: 12, level: 'contained' },
  tests: { state: 'tests-changed', sourceFiles: 1, testFiles: 1 },
}

export const renderDetails = (overrides: Partial<BlastRadius> = {}) =>
  render(<BlastRadiusDetails blastRadius={{ ...BASE_BLAST_RADIUS, ...overrides }} />)

/** The whole section, for a PR with no files and the given blast radius. */
export const renderSection = (overrides: Partial<BlastRadius> = {}) => {
  const analysis = buildAnalysis([])
  const blastRadius = { ...BASE_BLAST_RADIUS, ...overrides }
  return render(
    <BlastRadiusSection
      analysis={{ ...analysis, analysis: { ...analysis.analysis, blastRadius } }}
    />,
  )
}

export const modulesNamed = (count: number) =>
  Array.from({ length: count }, (_, i) => `src/module-${i + 1}`)

/** One metric's <dt>/<dd> pair. */
export const row = (label: string) =>
  within(screen.getByText(label, { selector: 'dt' }).parentElement as HTMLElement)

const LEVEL_TEXT = /^(?:Contained|Moderate|Wide)$/

/**
 * The level badge in the section's heading row. Since S7-T7 the heading shares a wrapper with
 * its "?" button, and the badge follows that wrapper.
 */
export const overallBadge = () =>
  screen.getByRole('heading', { name: 'Blast radius' }).parentElement?.nextElementSibling

export const rowBadge = (label: string) => row(label).queryByText(LEVEL_TEXT)

export const chipNames = (container: HTMLElement) =>
  within(container)
    .getAllByRole('listitem')
    .map((li) => li.textContent)
