/**
 * app/components/PRResultsSkeleton.tsx: the loading skeleton follows the results' columns and
 * order (D16, D22, S7-T9, S7-T38, S7.2-T8), so nothing jumps when the results arrive. It has the
 * layout of a PR with file findings. Its
 * cards have no headings, so each is found by what it shows.
 */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FILE_TYPE_ROW, RESULTS_CELL_BELOW_LG, RESULTS_CELL_FROM_LG } from '../_lib/surfaces'
import { PRResultsSkeleton } from '../PRResultsSkeleton'

const renderSkeleton = () => {
  const { container } = render(<PRResultsSkeleton />)
  const parts = [...(container.firstElementChild?.children ?? [])] as HTMLElement[]
  return { parts }
}

/** Texts of the real labels (p) in an element; the placeholders have no text. */
const labels = (el: Element) =>
  [...el.querySelectorAll('p')].map((p) => p.textContent).filter(Boolean)

describe('PRResultsSkeleton', () => {
  it('has the summary, the grid, Blast radius and Changed files, in that order', () => {
    const { parts } = renderSkeleton()

    expect(parts).toHaveLength(4)
    expect(parts.map((part) => part.tagName)).toEqual(['SECTION', 'DIV', 'SECTION', 'SECTION'])
    expect(parts[1]).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-2')
    expect(parts[3].querySelector('table')).not.toBeNull()
  })

  it('gives the summary the four tiles, Blast radius last, and the severity distribution', () => {
    const { parts } = renderSkeleton()
    const summary = parts[0]

    expect(labels(summary)).toEqual([
      'Files changed',
      'Lines changed',
      'Risk findings',
      'Blast radius',
    ])
    // The severity distribution's bar, the full width of the card.
    expect(summary.lastElementChild?.querySelector('.h-2\\.5')).not.toBeNull()
  })

  it('fills the two columns like the results: Files by type under Risk indicators from 1024 px, last below', () => {
    const { parts } = renderSkeleton()
    const grid = parts[1]
    const columns = [...grid.children] as HTMLElement[]

    expect(columns).toHaveLength(2)
    for (const column of columns) {
      expect(column).toHaveClass('contents', 'lg:flex', 'lg:flex-col')
    }
    const [left, right] = columns.map((column) => [...column.children])
    expect(left).toHaveLength(3)
    expect(right).toHaveLength(3)
    expect(grid.querySelector('[class*="row-span"]')).toBeNull()
    expect(labels(left[0])).toEqual(['Stars', 'Forks'])
    // Line changes: four tiles, as in LineChangesCard.
    expect(right[0].querySelector('.grid')?.children).toHaveLength(4)
    // Files by severity: one row per level, Critical to None.
    expect(right[1].querySelectorAll('.grid')).toHaveLength(5)
    // Files by type, one copy per width, each with three rows.
    expect(left[2]).toHaveClass(...RESULTS_CELL_FROM_LG.split(' '))
    expect(right[2]).toHaveClass(...RESULTS_CELL_BELOW_LG.split(' '))
    for (const cell of [left[2], right[2]]) {
      const typeRows = [...cell.querySelectorAll('div')].filter(
        (div) => div.className === FILE_TYPE_ROW,
      )
      expect(typeRows).toHaveLength(3)
    }
  })

  // D23, S7-T40: both sub-headings read the same in every result, so they show as text.
  it('gives Blast radius both sub-headings, its four rows and two area placeholders', () => {
    const { parts } = renderSkeleton()
    const section = parts[2]

    expect(labels(section)).toEqual([
      'Summary',
      'Files',
      'Modules',
      'Largest file',
      'Tests',
      'Affected areas',
    ])
    const areas = section.querySelector('.xl\\:grid-cols-2')
    expect(areas?.children).toHaveLength(2)
  })

  it('shows three file rows in the table and in the phone list', () => {
    const { parts } = renderSkeleton()
    const files = parts[3]

    expect(files.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(files.querySelector('.min-\\[641px\\]\\:hidden')?.children).toHaveLength(3)
  })
})
