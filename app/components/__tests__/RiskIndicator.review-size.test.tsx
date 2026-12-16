/**
 * RiskIndicator: R008, review size, as its own row in its severity group (D20, S7-T26 UI, #166).
 * It counts the whole PR, so it has no files to open: no <details>, and "Whole PR" in place of
 * a count. Without reviewSize, R008 falls back to the normal rule row.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { REVIEW_SIZE_WHY } from '../_lib/size'
import { PRResults } from '../PRResults'
import { RiskIndicator } from '../RiskIndicator'
import { buildAnalysis, buildReport, FILES } from './fixtures'
import { linesFile } from './review-size-fixtures'

const renderRisk = (files: ChangedFile[], withReviewSize = true) => {
  const { aggregate, reviewSize } = buildAnalysis(files).analysis
  render(
    <RiskIndicator aggregate={aggregate} reviewSize={withReviewSize ? reviewSize : undefined} />,
  )
}

/** The list item holding R008's row. */
const reviewSizeItem = () => screen.getByText('R008').closest('li') as HTMLElement

/** The severity group (badge and rules) that holds R008. */
const groupOf = (item: HTMLElement) => item.closest('ul')?.parentElement as HTMLElement

describe('RiskIndicator review size (R008)', () => {
  it('shows the counted lines, the rule, the why and "Whole PR"', () => {
    renderRisk([linesFile('src/catalog/shelves.ts', 250)])

    const item = within(reviewSizeItem())
    expect(item.getByText('Review size: 250 lines to review', { exact: false })).toBeInTheDocument()
    expect(item.getByText(REVIEW_SIZE_WHY)).toBeInTheDocument()
    expect(item.getByText('Whole PR')).toBeInTheDocument()
  })

  it('is a plain row, with nothing to open', () => {
    renderRisk([linesFile('src/catalog/shelves.ts', 250)])

    expect(reviewSizeItem().querySelector('details, summary, button')).toBeNull()
  })

  it.each([
    [100, 'Low'],
    [200, 'Medium'],
    [401, 'High'],
  ])('with %i lines, sits in the %s group', (lines, badge) => {
    renderRisk([linesFile('src/catalog/shelves.ts', lines)])

    expect(within(groupOf(reviewSizeItem())).getByText(badge)).toBeInTheDocument()
    expect(
      screen.getByText(`Review size: ${lines} lines to review`, { exact: false }),
    ).toBeInTheDocument()
  })

  it('leaves the other rules as rows that open', () => {
    renderRisk([linesFile('src/catalog/shelves.ts', 250), FILES.critical])

    expect(reviewSizeItem().querySelector('details')).toBeNull()
    expect(screen.getByText('R007').closest('details')).not.toBeNull()
  })

  it('without reviewSize, shows R008 as a normal rule row', () => {
    renderRisk([linesFile('src/catalog/shelves.ts', 250)], false)

    expect(reviewSizeItem().querySelector('details')).not.toBeNull()
    expect(screen.queryByText('Whole PR')).toBeNull()
    expect(screen.queryByText(/^Review size:/)).toBeNull()
  })

  it('PRResults passes the review size through', () => {
    render(
      <PRResults
        report={buildReport([linesFile('src/catalog/shelves.ts', 250)])}
        loading={false}
      />,
    )

    expect(within(reviewSizeItem()).getByText('Whole PR')).toBeInTheDocument()
    expect(
      screen.getByText('Review size: 250 lines to review', { exact: false }),
    ).toBeInTheDocument()
  })

  it('shows no review size row under 100 lines', () => {
    renderRisk([linesFile('src/catalog/shelves.ts', 99)])

    expect(screen.queryByText('R008')).toBeNull()
    expect(screen.queryByText('Whole PR')).toBeNull()
  })
})
