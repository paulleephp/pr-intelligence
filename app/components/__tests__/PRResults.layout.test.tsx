/**
 * The results page in reading order (D16, S7-T9): the summary, then the results grid, then Blast
 * radius, Files to look at and Changed files at full width. From 1024 px the grid has two
 * independent columns (D22, S7-T38): Project info and Risk indicators on the left; Line changes,
 * Files by severity and Files by type on the right. Below 1024 px the columns are `display:
 * contents`, so the cards form one column in DOM order, which is D16's. happy-dom has no layout,
 * so the order is the DOM order and the columns are checked by their classes.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NO_AREAS_TEXT } from '../_lib/areas'
import { PRResults } from '../PRResults'
import { buildReport, cleanReport, mixedReport, UNSCANNED } from './fixtures'

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

const cardFor = (heading: string) =>
  screen.getByRole('heading', { level: 2, name: heading }).closest('section') as HTMLElement

const nameOf = (el: Element) => el.querySelector('h2')?.textContent

/** The grid, its two columns and the cards in each, named by their headings. */
const gridColumns = () => {
  const grid = cardFor('Project info').closest('.grid') as HTMLElement
  const columns = [...grid.children] as HTMLElement[]
  const names = columns.map((column) => [...column.children].map(nameOf))
  return { grid, columns, names }
}

describe('PRResults layout', () => {
  it('shows the sections in reading order', () => {
    render(<PRResults report={mixedReport()} loading={false} />)

    expect(h2s()).toEqual([
      'Test PR',
      'Project info',
      'Risk indicators',
      'Line changes',
      'Files by severity',
      'Files by type',
      'Blast radius',
      'Changed files (5)',
    ])
  })

  it('puts the cards in two columns from 1024 px: Project info and Risk indicators left, the rest right', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const { grid, columns, names } = gridColumns()

    expect(grid).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-2')
    expect(columns).toHaveLength(2)
    for (const column of columns) {
      expect(column).toHaveClass('lg:flex', 'lg:flex-col', 'lg:min-w-0')
    }
    expect(names).toEqual([
      ['Project info', 'Risk indicators'],
      ['Line changes', 'Files by severity', 'Files by type'],
    ])
    // Independent columns: no card spans rows any more (D16's Files by severity did).
    expect(grid.querySelector('[class*="row-span"]')).toBeNull()
    // Full width, after the grid.
    expect(grid.nextElementSibling).toBe(cardFor('Blast radius'))
    expect(grid).not.toContainElement(cardFor('Changed files (5)'))
  })

  // Below 1024 px the columns add no box, so the grid lays out the cards themselves, one per
  // row, in DOM order: D16's order, with nothing reordered at any width.
  it('keeps one column in D16 order below 1024 px', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const { grid, columns, names } = gridColumns()

    for (const column of columns) {
      expect(column).toHaveClass('contents')
      expect(column.className).not.toMatch(/(^|\s)(flex|grid|block)(\s|$)/)
    }
    // No CSS order on the grid, the columns or the cards' cells, at any width.
    const cells = columns.flatMap((column) => [...column.children])
    for (const el of [grid, ...columns, ...cells]) {
      expect(el.className).not.toMatch(/(^|\s|:)order-/)
    }
    expect(names.flat()).toEqual([
      'Project info',
      'Risk indicators',
      'Line changes',
      'Files by severity',
      'Files by type',
    ])
  })

  // D3: with no findings there are no severity breakdowns; the rest keeps its order (D16).
  it('keeps the order with no findings, leaving out only the severity breakdowns', () => {
    render(<PRResults report={cleanReport()} loading={false} />)

    expect(h2s()).toEqual([
      'Test PR',
      'Project info',
      'Risk indicators',
      'Line changes',
      'Files by type',
      'Blast radius',
      'Changed files (1)',
    ])
    expect(gridColumns().names).toEqual([
      ['Project info', 'Risk indicators'],
      ['Line changes', 'Files by type'],
    ])
    expect(screen.queryByRole('heading', { name: 'Severity distribution' })).toBeNull()
    expect(within(cardFor('Blast radius')).getByText(NO_AREAS_TEXT)).toBeInTheDocument()
  })

  it('leaves Files by type out, not empty, for a PR with no changed files', () => {
    render(<PRResults report={buildReport([UNSCANNED.unchanged])} loading={false} />)

    expect(gridColumns().names).toEqual([['Project info', 'Risk indicators'], ['Line changes']])
  })

  // The summary's tile shows only the level; Files, Modules, Largest file and Tests are in the
  // Blast radius section, once.
  it('shows the blast radius level in the summary and the details in the Blast radius section', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const summary = cardFor('Test PR')
    const section = cardFor('Blast radius')

    // The tile's label holds "Blast radius" and its "?" button (S7-T7); the value follows it.
    const label = within(summary).getByText('Blast radius').closest('p')
    expect(label?.nextElementSibling?.textContent).toBe('Moderate')
    for (const label of ['Files', 'Modules', 'Largest file', 'Tests']) {
      expect(within(summary).queryByText(label, { selector: 'dt' })).toBeNull()
      expect(screen.getAllByText(label, { selector: 'dt' })).toHaveLength(1)
      expect(within(section).getByText(label, { selector: 'dt' })).toBeInTheDocument()
    }
    expect(
      within(section).getByRole('heading', { level: 3, name: 'Affected areas' }),
    ).toBeInTheDocument()
  })
})
