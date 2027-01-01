/**
 * app/components/BlastRadius.tsx: the Blast radius section (S4-T2, S7-T9), rendering what the real engine
 * computes. The other tests pass a hand-built BlastRadius so each value can be set on its
 * own, one file per part of the section: BlastRadius.levels, .files, .modules and .test-signal.
 * The module chips and "+N more" are in ModuleList.test.tsx.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { BlastRadiusSection } from '../BlastRadius'
import { chipNames, overallBadge, row, rowBadge } from './blast-radius-utils'
import { buildAnalysis } from './report-fixtures'

const file = (filename: string): ChangedFile => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -1 +1 @@\n+x',
})

describe('BlastRadiusSection', () => {
  // The S4-T1 spot check, through the real engine.
  it('shows what the engine computes for a PR touching four modules', () => {
    const files = ['src/auth/a.ts', 'src/db/b.ts', 'packages/ui/c.tsx', '.github/workflows/ci.yml']
    render(<BlastRadiusSection analysis={buildAnalysis(files.map(file))} />)

    expect(overallBadge()).toHaveTextContent(/^Wide$/)
    expect(row('Files').getByText('4 files')).toBeInTheDocument()
    expect(rowBadge('Files')).toHaveTextContent(/^Contained$/)
    expect(row('Modules').getByText('4 modules')).toBeInTheDocument()
    expect(rowBadge('Modules')).toHaveTextContent(/^Wide$/)
    expect(chipNames(screen.getByText('4 modules').parentElement as HTMLElement)).toEqual([
      '.github',
      'packages/ui',
      'src/auth',
      'src/db',
    ])
    expect(row('Tests').getByText('No tests changed for 3 source files')).toBeInTheDocument()
  })

  // D16: the details and Affected areas are one section, under one level-2 heading.
  it('puts the details and Affected areas under the "Blast radius" heading', () => {
    const { container } = render(<BlastRadiusSection analysis={buildAnalysis([])} />)
    const section = container.querySelector('section') as HTMLElement

    expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent(/^Blast radius$/)
    expect(within(section).getByText('Files', { selector: 'dt' })).toBeInTheDocument()
    expect(
      within(section).getByRole('heading', { level: 3, name: 'Affected areas' }),
    ).toBeInTheDocument()
  })

  // S7-T40 (D23): "Summary" heads the rows, as "Affected areas" heads the areas.
  it('has the level-3 headings "Summary" then "Affected areas", after the h2', () => {
    const { container } = render(<BlastRadiusSection analysis={buildAnalysis([])} />)
    const section = container.querySelector('section') as HTMLElement
    const headings = within(section).getAllByRole('heading')

    expect(headings.map((h) => [h.tagName, h.textContent])).toEqual([
      ['H2', 'Blast radius'],
      ['H3', 'Summary'],
      ['H3', 'Affected areas'],
    ])
  })

  it('puts "Summary" before the Files row', () => {
    const { container } = render(<BlastRadiusSection analysis={buildAnalysis([])} />)
    const summary = screen.getByRole('heading', { level: 3, name: 'Summary' })
    const files = within(container).getByText('Files', { selector: 'dt' })

    expect(summary.compareDocumentPosition(files) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
