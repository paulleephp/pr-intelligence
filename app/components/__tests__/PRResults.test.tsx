import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SEVERITY_SCORES } from '@/lib/diff/constants/patterns'
import { NO_AREAS_TEXT } from '../_lib/areas'
import { PRResults } from '../PRResults'
import {
  buildReport,
  cleanReport,
  FILES,
  mixedReport,
  REVIEW_SIZE_ONLY,
  UNSCANNED,
} from './fixtures'

// While loading, and the change to the results: PRResults.loading.test.tsx.
describe('PRResults', () => {
  it('renders nothing before a report exists', () => {
    const { container } = render(<PRResults report={null} loading={false} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders every report section once loaded', () => {
    render(<PRResults report={mixedReport()} loading={false} />)

    expect(screen.getByRole('heading', { name: 'Test PR' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Files by severity' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Line changes' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Risk indicators' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Changed files (5)' })).toBeInTheDocument()
  })

  // S7.2-T9: the response's Markdown summary reaches the Line changes card.
  it('puts the Markdown line in the Line changes card', () => {
    const report = mixedReport()
    report.analysis.markdown = { files: 1, specTools: [{ tool: 'kiro', folders: 1 }] }
    render(<PRResults report={report} loading={false} />)
    const card = screen.getByRole('heading', { name: 'Line changes' }).closest('section')

    expect(card).toHaveTextContent('Not counted: 1 Markdown file, not scanned (Kiro: 1 spec)')
  })

  // banh-mi, #131: R013 is a finding with no area, so having findings isn't having areas (D16).
  it('shows the no-areas text, and the other sections, with findings but no file in an area', () => {
    render(<PRResults report={buildReport([FILES.clean, FILES.medium])} loading={false} />)

    expect(screen.getByRole('heading', { name: 'Files by severity' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.getByText(NO_AREAS_TEXT)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Risk indicators' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Changed files (2)' })).toBeInTheDocument()
  })

  // D3 (user, 2026-12-04): severity breakdowns say nothing about a PR with no findings, so they
  // aren't rendered, and the unscanned count moves into Risk indicators. Line changes keeps its
  // own card either way (D16). Each unscanned file also has its own "Not scanned" badge, so the notes are matched
  // in full.
  describe('severity breakdowns', () => {
    const BREAKDOWNS = ['Severity distribution', 'Files by severity']
    // D19: the reasons with counts; a tie keeps the order not JS or TS, binary, no diff.
    const OLD_NOTE = 'Not scanned: 2 files (1 binary, 1 no diff)'
    const NEW_NOTE = "2 files weren't scanned (1 binary, 1 no diff)."
    // The unchanged file has no patch either, but isn't counted as unscanned.
    const unscanned = [UNSCANNED.binary, UNSCANNED.noPatch, UNSCANNED.unchanged]

    it('leaves them out with 0 findings, and counts the unscanned files once', () => {
      render(<PRResults report={buildReport([FILES.clean, ...unscanned])} loading={false} />)

      for (const name of BREAKDOWNS) {
        expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument()
      }
      expect(screen.getByText(NEW_NOTE)).toBeInTheDocument()
      expect(screen.queryByText(OLD_NOTE)).not.toBeInTheDocument()
    })

    it('shows them with 1 finding, with the unscanned count under Files by severity', () => {
      render(<PRResults report={buildReport([FILES.low, ...unscanned])} loading={false} />)

      for (const name of BREAKDOWNS) {
        expect(screen.getByRole('heading', { name })).toBeInTheDocument()
      }
      expect(screen.getByText(OLD_NOTE)).toBeInTheDocument()
      expect(screen.queryByText(NEW_NOTE)).not.toBeInTheDocument()
    })

    // S7.2-T8 (D3): Files by severity needs a file with a finding. R008 (the PR's size) has no
    // file, so alone it would show Critical to Low all at 0.
    it.each([
      ['hides', 'only R008 fired', [REVIEW_SIZE_ONLY], 1],
      ['shows', 'R008 and a file finding fired', [REVIEW_SIZE_ONLY, FILES.low], 2],
    ])('%s Files by severity when %s', (action, _, files, totalFindings) => {
      const report = buildReport(files)
      render(<PRResults report={report} loading={false} />)

      expect(report.analysis.analysis.aggregate.totalFindings).toBe(totalFindings)
      const heading = screen.queryByRole('heading', { name: 'Files by severity' })
      if (action === 'shows') expect(heading).toBeInTheDocument()
      else expect(heading).toBeNull()
    })

    it('has no unscanned note with 0 findings when every file was scanned', () => {
      render(<PRResults report={cleanReport()} loading={false} />)

      expect(screen.getByText('No risky changes detected')).toBeInTheDocument()
      expect(document.body.textContent).not.toMatch(/scanned/i)
    })

    // getByRole fails on a second match, so this also checks that the section isn't shown twice.
    it.each([
      ['0 findings', FILES.clean, '+2'],
      ['1 finding', FILES.low, '+1'],
    ])('with %s, shows Line changes once, in its own card', (_, file, added) => {
      render(<PRResults report={buildReport([file])} loading={false} />)
      const section = screen.getByRole('heading', { name: 'Line changes' })

      expect(section.tagName).toBe('H2')
      expect(
        within(section.parentElement as HTMLElement).getByText('Added').nextElementSibling,
      ).toHaveTextContent(added)
    })
  })

  // Key decision (AGENTS.md): color-coded severity groups, NO raw scores shown to users.
  // Regression: unchanged files were counted in some of these numbers and not others.
  it('counts the same files everywhere on the page when the PR has an unchanged file', () => {
    render(
      <PRResults
        report={buildReport([FILES.high, UNSCANNED.binary, UNSCANNED.unchanged])}
        loading={false}
      />,
    )
    const filesBySeverity = within(
      screen.getByRole('heading', { name: 'Files by severity' }).parentElement as HTMLElement,
    )
      .getAllByRole('listitem')
      .reduce((sum, item) => sum + Number(item.lastElementChild?.textContent), 0)
    const notScanned = Number(
      screen.getByText(/Not scanned: \d+ file/).textContent?.match(/(\d+) file/)?.[1],
    )

    expect({
      filesChanged: Number(screen.getByText('Files changed').nextElementSibling?.textContent),
      tableRows: within(screen.getByRole('table')).getAllByRole('row').length - 1,
      bySeverityPlusNotScanned: filesBySeverity + notScanned,
    }).toEqual({ filesChanged: 2, tableRows: 2, bySeverityPlusNotScanned: 2 })
  })

  describe('never exposes raw risk scores', () => {
    it('does not mention scores anywhere', () => {
      render(<PRResults report={mixedReport()} loading={false} />)

      expect(document.body.textContent).not.toMatch(/score/i)
    })

    it('does not render any internal severity score value as a standalone number', () => {
      render(<PRResults report={mixedReport()} loading={false} />)

      for (const score of Object.values(SEVERITY_SCORES)) {
        expect(screen.queryByText(String(score), { exact: true })).not.toBeInTheDocument()
      }
    })
  })
})
