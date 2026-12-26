/**
 * The results page in reading order (D16, S7-T9): the summary, then the results grid, then Blast
 * radius, Files to look at and Changed files at full width. From 1024 px the grid has two
 * independent columns (D22, S7-T38). S7.2-T8 balances them: with a file finding, Files by type
 * goes under Risk indicators, otherwise under Line changes. Below 1024 px the columns are
 * `display: contents`, so the cards form one column in DOM order, which is D16's. Files by type
 * is rendered twice with a file finding, one copy hidden at each width. happy-dom has no layout
 * or CSS, so the order is the DOM order and the columns and widths are checked by their classes.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NO_AREAS_TEXT } from '../_lib/areas'
import { RESULTS_CELL_BELOW_LG, RESULTS_CELL_FROM_LG } from '../_lib/surfaces'
import { PRResults } from '../PRResults'
import { buildReport, cleanReport, mixedReport, REVIEW_SIZE_ONLY, UNSCANNED } from './fixtures'

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

const cardFor = (heading: string) =>
  screen.getByRole('heading', { level: 2, name: heading }).closest('section') as HTMLElement

const nameOf = (el: Element) => el.querySelector('h2')?.textContent

// A cell is display: none below 1024 px with `hidden`, and from 1024 px with `lg:hidden`.
const shownBelowLg = (cell: Element) => !cell.classList.contains('hidden')
const shownFromLg = (cell: Element) => !cell.classList.contains('lg:hidden')

/** The grid, its two columns and the cards in each, named by their headings, at each width. */
const gridColumns = () => {
  const grid = cardFor('Project info').closest('.grid') as HTMLElement
  const columns = [...grid.children] as HTMLElement[]
  const namesWhere = (shown: (cell: Element) => boolean) =>
    columns.map((column) => [...column.children].filter(shown).map(nameOf))
  return { grid, columns, fromLg: namesWhere(shownFromLg), belowLg: namesWhere(shownBelowLg) }
}

const D16_ORDER = [
  'Project info',
  'Risk indicators',
  'Line changes',
  'Files by severity',
  'Files by type',
]

describe('PRResults layout', () => {
  // The DOM holds both copies of Files by type; each width shows one (the next two tests).
  it('shows the sections in reading order', () => {
    render(<PRResults report={mixedReport()} loading={false} />)

    expect(h2s()).toEqual([
      'Test PR',
      'Project info',
      'Risk indicators',
      'Files by type',
      'Line changes',
      'Files by severity',
      'Files by type',
      'Blast radius',
      'Changed files (5)',
    ])
  })

  it('puts the cards in two columns from 1024 px, Files by type under Risk indicators with a file finding', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const { grid, columns, fromLg } = gridColumns()

    expect(grid).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-2')
    expect(columns).toHaveLength(2)
    for (const column of columns) {
      expect(column).toHaveClass('lg:flex', 'lg:flex-col', 'lg:min-w-0')
    }
    expect(fromLg).toEqual([
      ['Project info', 'Risk indicators', 'Files by type'],
      ['Line changes', 'Files by severity'],
    ])
    // Each copy of Files by type is hidden at the other width.
    const [left, right] = columns.map((column) => column.lastElementChild)
    expect(left).toHaveClass(...RESULTS_CELL_FROM_LG.split(' '))
    expect(right).toHaveClass(...RESULTS_CELL_BELOW_LG.split(' '))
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
    const { grid, columns, belowLg } = gridColumns()

    for (const column of columns) {
      expect(column).toHaveClass('contents')
      expect(column.className).not.toMatch(/(^|\s)(flex|grid|block)(\s|$)/)
    }
    // No CSS order on the grid, the columns or the cards' cells, at any width.
    const cells = columns.flatMap((column) => [...column.children])
    for (const el of [grid, ...columns, ...cells]) {
      expect(el.className).not.toMatch(/(^|\s|:)order-/)
    }
    expect(belowLg.flat()).toEqual(D16_ORDER)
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
    const { fromLg, belowLg } = gridColumns()
    expect(fromLg).toEqual([
      ['Project info', 'Risk indicators'],
      ['Line changes', 'Files by type'],
    ])
    expect(belowLg).toEqual(fromLg)
    expect(screen.queryByRole('heading', { name: 'Severity distribution' })).toBeNull()
    expect(within(cardFor('Blast radius')).getByText(NO_AREAS_TEXT)).toBeInTheDocument()
  })

  // S7.2-T8: R008 is about the whole PR, so with no file finding Files by type stays on the right.
  it('keeps Files by type under Line changes, once, when R008 is the only finding', () => {
    render(<PRResults report={buildReport([REVIEW_SIZE_ONLY])} loading={false} />)
    const { fromLg, belowLg } = gridColumns()

    expect(screen.getAllByRole('heading', { name: 'Files by type' })).toHaveLength(1)
    expect(fromLg).toEqual([
      ['Project info', 'Risk indicators'],
      ['Line changes', 'Files by type'],
    ])
    expect(belowLg).toEqual(fromLg)
  })

  it('leaves Files by type out, not empty, for a PR with no changed files', () => {
    render(<PRResults report={buildReport([UNSCANNED.unchanged])} loading={false} />)

    expect(gridColumns().fromLg).toEqual([['Project info', 'Risk indicators'], ['Line changes']])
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
