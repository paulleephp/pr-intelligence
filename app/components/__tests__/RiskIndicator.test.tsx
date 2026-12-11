import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { NOT_SCANNED_REASONS } from '../_lib/file-display'
import { RiskIndicator } from '../RiskIndicator'
import { buildAnalysis, FILES, mixedReport } from './fixtures'

const aggregateOf = (files: Parameters<typeof buildAnalysis>[0]) =>
  buildAnalysis(files).analysis.aggregate

describe('RiskIndicator', () => {
  // D3: the wording is from design/analysis-empty.html.
  describe('with no findings', () => {
    const clean = aggregateOf([FILES.clean])

    it("says nothing was detected, and that this doesn't prove the change is safe", () => {
      render(<RiskIndicator aggregate={clean} />)

      expect(screen.getByText('No risky changes detected')).toBeInTheDocument()
      expect(
        screen.getByText(
          "None of the rules matched this PR. The rules only cover known patterns, so this doesn't prove the change is safe.",
        ),
      ).toBeInTheDocument()
    })

    it.each([
      [1, `1 file wasn't scanned ${NOT_SCANNED_REASONS}.`],
      [3, `3 files weren't scanned ${NOT_SCANNED_REASONS}.`],
    ])('with %i unscanned, says: %s', (unscannedCount, note) => {
      render(<RiskIndicator aggregate={clean} unscannedCount={unscannedCount} />)

      expect(screen.getByText(note)).toBeInTheDocument()
    })

    it('has no unscanned note when every file was scanned', () => {
      render(<RiskIndicator aggregate={clean} unscannedCount={0} />)

      expect(screen.queryByText(/scanned/)).not.toBeInTheDocument()
    })
  })

  // PRDashboard shows the unscanned count when there are findings.
  it('shows neither the no-findings message nor the unscanned note when there are findings', () => {
    render(<RiskIndicator aggregate={aggregateOf([FILES.low])} unscannedCount={2} />)

    expect(screen.queryByText('No risky changes detected')).not.toBeInTheDocument()
    expect(screen.queryByText(/scanned/)).not.toBeInTheDocument()
  })

  it('uses the plural for a level with several findings', () => {
    const twoCritical = { ...FILES.critical, filename: 'src/other.ts' }
    render(<RiskIndicator aggregate={aggregateOf([FILES.critical, twoCritical])} />)

    expect(screen.getByText('2 findings')).toBeInTheDocument()
  })

  it('groups findings by severity, most severe first, skipping empty levels', () => {
    render(<RiskIndicator aggregate={aggregateOf([FILES.low, FILES.critical])} />)

    const headings = screen
      .getAllByText(/^\d+ findings?$/)
      .map((el) => el.previousSibling?.textContent)
    expect(headings).toEqual(['Critical', 'Low'])
    expect(screen.queryByText('High')).not.toBeInTheDocument()
  })

  it('pluralises the finding count', () => {
    render(<RiskIndicator aggregate={mixedReport().analysis.analysis.aggregate} />)

    expect(screen.getAllByText('1 finding')).toHaveLength(4) // one per level
    expect(screen.queryByText(/findings$/)).not.toBeInTheDocument()
  })

  it('lists each triggered rule with its condition, ID and count', () => {
    render(<RiskIndicator aggregate={mixedReport().analysis.analysis.aggregate} />)
    const rule = screen.getByText('Private key/api key pattern detected').closest('summary')

    expect(rule).toHaveTextContent('R007')
    expect(rule).toHaveTextContent(/1$/)
  })

  it('reveals the affected files and messages when a rule is expanded', async () => {
    const user = userEvent.setup()
    render(<RiskIndicator aggregate={mixedReport().analysis.analysis.aggregate} />)
    const summary = screen
      .getByText('Authentication files modified')
      .closest('summary') as HTMLElement
    const details = summary.closest('details') as HTMLDetailsElement

    expect(details.open).toBe(false)
    await user.click(summary)

    expect(details.open).toBe(true)
    expect(within(details).getByText('src/auth/session.ts')).toBeInTheDocument()
    expect(within(details).getByText('Potential auth change detected')).toBeInTheDocument()
  })

  it("only lists a rule's own findings under it", () => {
    render(<RiskIndicator aggregate={mixedReport().analysis.analysis.aggregate} />)
    const details = screen.getByText('Crypto algo changed').closest('details') as HTMLElement

    expect(within(details).getAllByText(/^src\//)).toHaveLength(1)
    expect(within(details).getByText('src/hash.ts')).toBeInTheDocument()
  })
})
