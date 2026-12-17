/**
 * The results page in reading order (D16, S7-T9): the summary, then a two-column grid from 1024 px
 * (Project info, Risk indicators, Line changes, Files by severity over two rows, Files by type),
 * then Blast radius, Files to look at and Changed files at full width. Below 1024 px it's one
 * column in the same order. happy-dom has no layout, so the order is the DOM order and the grid
 * is checked by its classes.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NO_AREAS_TEXT } from '../_lib/areas'
import { PRResults } from '../PRResults'
import { buildReport, cleanReport, mixedReport, UNSCANNED } from './fixtures'

const h2s = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

const cardFor = (heading: string) =>
  screen.getByRole('heading', { level: 2, name: heading }).closest('section') as HTMLElement

/** The grid's cells, each named by the heading of the card it holds. */
const gridCells = () => {
  const grid = cardFor('Project info').parentElement?.parentElement as HTMLElement
  const cells = [...grid.children] as HTMLElement[]
  const names = cells.map((cell) => cell.querySelector('h2')?.textContent)
  return { grid, cells, names }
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

  it('pairs the cards from 1024 px, Files by severity over two rows beside Line changes and Files by type', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const { grid, cells, names } = gridCells()

    expect(grid).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-2')
    expect(names).toEqual([
      'Project info',
      'Risk indicators',
      'Line changes',
      'Files by severity',
      'Files by type',
    ])
    expect(cells.filter((cell) => cell.classList.contains('lg:row-span-2'))).toEqual([cells[3]])
    // Full width, after the grid.
    expect(grid.nextElementSibling).toBe(cardFor('Blast radius'))
    expect(grid).not.toContainElement(cardFor('Changed files (5)'))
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
    expect(gridCells().names).toEqual([
      'Project info',
      'Risk indicators',
      'Line changes',
      'Files by type',
    ])
    expect(screen.queryByRole('heading', { name: 'Severity distribution' })).toBeNull()
    expect(within(cardFor('Blast radius')).getByText(NO_AREAS_TEXT)).toBeInTheDocument()
  })

  it('leaves the Files by type cell out, not empty, for a PR with no changed files', () => {
    render(<PRResults report={buildReport([UNSCANNED.unchanged])} loading={false} />)

    expect(gridCells().names).toEqual(['Project info', 'Risk indicators', 'Line changes'])
  })

  // The summary's tile shows only the level; Files, Modules, Largest file and Tests are in the
  // Blast radius section, once.
  it('shows the blast radius level in the summary and the details in the Blast radius section', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const summary = cardFor('Test PR')
    const section = cardFor('Blast radius')

    expect(within(summary).getByText('Blast radius').nextElementSibling?.textContent).toBe(
      'Moderate',
    )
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
