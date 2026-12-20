/**
 * app/components/PRResultsSkeleton.tsx: the loading skeleton follows the results' order (D16,
 * S7-T9), so nothing jumps when the results arrive. It has the layout of a PR with findings. Its
 * cards have no headings, so each is found by what it shows.
 */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FILE_TYPE_ROW } from '../_lib/surfaces'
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

  it('fills the grid like the results: Project info, Risk indicators, Line changes, Files by severity over two rows, Files by type', () => {
    const { parts } = renderSkeleton()
    const cells = [...parts[1].children]

    expect(cells).toHaveLength(5)
    expect(labels(cells[0])).toEqual(['Stars', 'Forks'])
    expect(cells.map((cell) => cell.classList.contains('lg:row-span-2'))).toEqual([
      false,
      false,
      false,
      true,
      false,
    ])
    // Files by severity: one row per level, Critical to None.
    expect(cells[3].querySelectorAll('.grid')).toHaveLength(5)
    const typeRows = [...cells[4].querySelectorAll('div')].filter(
      (div) => div.className === FILE_TYPE_ROW,
    )
    expect(typeRows).toHaveLength(3)
    // Line changes: four tiles, as in LineChangesCard.
    expect(cells[2].querySelector('.grid')?.children).toHaveLength(4)
  })

  it('gives Blast radius its four rows and two area placeholders', () => {
    const { parts } = renderSkeleton()
    const section = parts[2]

    expect(labels(section)).toEqual(['Files', 'Modules', 'Largest file', 'Tests'])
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
