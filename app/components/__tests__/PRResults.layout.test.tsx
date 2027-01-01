/**
 * The results page in reading order (D16, S7-T9): the summary, then the results grid, then Blast
 * radius, AI assessment, Files to look at and Changed files at full width (S8-C35). From 1024 px
 * the grid has two independent columns (D22, S7-T38), and Files by type ends the one that is
 * shorter without it (S7.4-T1). Below 1024 px the columns are `display: contents`, so the cards
 * form one column in DOM order, which is D16's. Files by type has a copy at the end of each column,
 * and one is hidden. happy-dom has no layout or CSS: every height is 0, a tie, so Files by type
 * goes right unless a test stubs the heights; the order is the DOM order, and the columns and
 * widths are checked by their classes. The choice itself: use-shorter-column.test.tsx.
 */
import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NO_AREAS_TEXT } from '../_lib/areas'
import { RESULTS_CELL_BELOW_LG, RESULTS_CELL_FROM_LG } from '../_lib/surfaces'
import { PRResults } from '../PRResults'
import {
  buildReport,
  cleanReport,
  FILES,
  mixedReport,
  REVIEW_SIZE_ONLY,
  UNSCANNED,
} from './report-fixtures'

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

const cardFor = (heading: string) =>
  screen.getByRole('heading', { level: 2, name: heading }).closest('section') as HTMLElement

const nameOf = (el: Element) => el.querySelector('h2')?.textContent

// A cell is display: none below 1024 px with `hidden`, and from 1024 px with `lg:hidden`, or
// with `hidden` and no `lg:block` to undo it.
const shownBelowLg = (cell: Element) => !cell.classList.contains('hidden')
const shownFromLg = ({ classList }: Element) =>
  !classList.contains('lg:hidden') &&
  (!classList.contains('hidden') || classList.contains('lg:block'))

/** The grid, its two columns and the cards in each, named by their headings, at each width. */
const gridColumns = () => {
  const grid = cardFor('Project info').closest('.grid') as HTMLElement
  const columns = [...grid.children] as HTMLElement[]
  const namesWhere = (shown: (cell: Element) => boolean) =>
    columns.map((column) => [...column.children].filter(shown).map(nameOf))
  return { grid, columns, fromLg: namesWhere(shownFromLg), belowLg: namesWhere(shownBelowLg) }
}

/** Stubs the layout so the right column is taller: its last card, Files by severity, ends lower. */
const rightColumnTaller = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const bottom = this.querySelector('h2')?.textContent === 'Files by severity' ? 1000 : 10
    return { top: 0, bottom } as DOMRect
  })

afterEach(() => {
  vi.restoreAllMocks()
})

const D16_ORDER = [
  'Project info',
  'Risk indicators',
  'Line changes',
  'Files by severity',
  'Files by type',
]

describe('PRResults layout', () => {
  // The DOM holds both copies of Files by type; one is shown (the next tests).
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
      'AI assessment',
      'Changed files (5)',
    ])
  })

  // S8-C35: AI assessment above the long Changed files table; Files to look at stays right above
  // it, where its files are marked Not scanned (D19).
  it('puts AI assessment after Blast radius, then Files to look at and Changed files', () => {
    render(<PRResults report={buildReport([FILES.high, UNSCANNED.notJsTs])} loading={false} />)

    expect(h2s().slice(-4)).toEqual([
      'Blast radius',
      'AI assessment',
      'Files to look at (1)',
      'Changed files (2)',
    ])
  })

  it('puts the cards in two columns from 1024 px, Files by type on the right on a tie', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const { grid, columns, fromLg, belowLg } = gridColumns()

    expect(grid).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-2')
    expect(columns).toHaveLength(2)
    for (const column of columns) {
      expect(column).toHaveClass('lg:flex', 'lg:flex-col', 'lg:min-w-0')
    }
    expect(fromLg).toEqual([
      ['Project info', 'Risk indicators'],
      ['Line changes', 'Files by severity', 'Files by type'],
    ])
    expect(belowLg).toEqual(fromLg)
    // The left copy is hidden at every width.
    const [left, right] = columns.map((column) => column.lastElementChild)
    expect(left).toHaveClass('hidden')
    expect(left).not.toHaveClass('lg:block')
    expect(right).not.toHaveClass('hidden', 'lg:hidden')
    // Independent columns: no card spans rows any more (D16's Files by severity did).
    expect(grid.querySelector('[class*="row-span"]')).toBeNull()
    // Full width, after the grid.
    expect(grid.nextElementSibling).toBe(cardFor('Blast radius'))
    expect(grid).not.toContainElement(cardFor('Changed files (5)'))
  })

  it('moves Files by type under Risk indicators from 1024 px when the left column is shorter', () => {
    rightColumnTaller()
    render(<PRResults report={mixedReport()} loading={false} />)
    const { columns, fromLg, belowLg } = gridColumns()

    expect(fromLg).toEqual([
      ['Project info', 'Risk indicators', 'Files by type'],
      ['Line changes', 'Files by severity'],
    ])
    expect(belowLg.flat()).toEqual(D16_ORDER)
    // Each copy of Files by type is hidden at the other width.
    const [left, right] = columns.map((column) => column.lastElementChild)
    expect(left).toHaveClass(...RESULTS_CELL_FROM_LG.split(' '))
    expect(right).toHaveClass(...RESULTS_CELL_BELOW_LG.split(' '))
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
      'Files by type',
      'Line changes',
      'Files by type',
      'Blast radius',
      'AI assessment',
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

  // D3: size is no finding (S8-C19), so a medium-size PR alone brings no Files by severity.
  it('shows Files by type once, under Line changes, for a medium-size PR with no findings', () => {
    render(<PRResults report={buildReport([REVIEW_SIZE_ONLY])} loading={false} />)
    const { fromLg, belowLg } = gridColumns()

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
