/**
 * The Review size tile (S8-C19, D35): third in the summary, its band on the neutral badge and
 * the counted lines in the hint; "0" and "No JS/TS lines to count" with nothing counted. Size
 * isn't a risk: it never changes the overall risk or the Risk findings count, and Risk
 * indicators has no row for it. The bands themselves: lib/__tests__/review-size.bands.test.ts.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { PRResults } from '../PRResults'
import { PRSummary } from '../PRSummary'
import { buildReport, FILES } from './report-fixtures'
import { linesFile } from './review-size-fixtures'

const HINT_END = 'not counting tests, fixtures, config or generated files'

const renderSummary = (files: ChangedFile[]) => render(<PRSummary report={buildReport(files)} />)

/** The tile's value and hint, by its label. */
const getTile = (label: string) => {
  const [value, hint] = [...(screen.getByText(label).parentElement?.children ?? [])].slice(1)

  return { value: value?.textContent, hint: hint?.textContent }
}

const getOverallRisk = () => screen.getByText('Overall risk').nextElementSibling?.textContent

describe('ReviewSizeTile', () => {
  it.each([
    [1, 'Small'],
    [99, 'Small'],
    [100, 'Medium'],
    [199, 'Medium'],
    [200, 'Large'],
    [400, 'Large'],
    [401, 'Very large'],
  ])('names %i counted lines %s', (lines, band) => {
    renderSummary([linesFile('src/shelves.ts', lines)])

    expect(getTile('Review size').value).toBe(band)
  })

  it('counts the lines in the hint, with a thousands separator', () => {
    renderSummary([linesFile('src/shelves.ts', 1_284)])

    expect(getTile('Review size').hint).toBe(`1,284 JS/TS lines, ${HINT_END}`)
  })

  it('says "1 JS/TS line" for one line', () => {
    renderSummary([linesFile('src/shelves.ts', 1)])

    expect(getTile('Review size').hint).toBe(`1 JS/TS line, ${HINT_END}`)
  })

  it('shows 0 and no badge when no JS/TS lines were counted', () => {
    renderSummary([])

    expect(getTile('Review size')).toEqual({ value: '0', hint: 'No JS/TS lines to count' })
    expect(screen.queryByText(/^(Small|Medium|Large|Very large)$/)).toBeNull()
  })
})

describe('Review size is not a risk', () => {
  it('gives a 950-line PR with no findings no overall risk, and a very large size', () => {
    renderSummary([linesFile('src/shelves.ts', 950)])

    expect(getOverallRisk()).toBe('No risks')
    expect(getTile('Risk findings').value).toBe('0')
    expect(getTile('Review size').value).toBe('Very large')
  })

  it.each([1, 150, 250, 950])(
    "doesn't change the overall risk or the findings count at %i lines",
    (lines) => {
      const { unmount } = renderSummary([FILES.low, linesFile('src/shelves.ts', 0)])
      const before = { risk: getOverallRisk(), findings: getTile('Risk findings').value }
      unmount()
      renderSummary([FILES.low, linesFile('src/shelves.ts', lines)])

      expect({ risk: getOverallRisk(), findings: getTile('Risk findings').value }).toEqual(before)
    },
  )

  it('has no row in Risk indicators', () => {
    render(
      <PRResults
        report={buildReport([linesFile('src/shelves.ts', 950), FILES.low])}
        loading={false}
      />,
    )

    const indicators = screen.getByRole('heading', { name: 'Risk indicators' }).closest('section')
    expect(indicators).not.toBeNull()
    expect(within(indicators as HTMLElement).queryByText(/R04|Review size|Whole PR/)).toBeNull()
  })
})
