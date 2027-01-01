/**
 * "Files by type" (S6-T16, D11) in the results. Rows are striped (FILE_TYPE_ROW, odd:bg-inset).
 * Where it sits on the page, and its skeleton: PRResults.layout.test.tsx.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FILE_TYPE_ROW } from '../_lib/surfaces'
import { FilesByType } from '../FilesByType'
import { PRResults } from '../PRResults'
import {
  buildAnalysis,
  buildReport,
  cleanReport,
  FILES,
  mixedReport,
  UNSCANNED,
} from './report-fixtures'

const card = () => screen.queryByRole('heading', { name: 'Files by type' })?.closest('section')
const rows = () =>
  within(screen.getByRole('list', { name: 'Files by type' })).getAllByRole('listitem')
/** In the results, one copy per column (S7.4-T1): each copy's rows. */
const rowsPerCopy = () =>
  screen.getAllByRole('list', { name: 'Files by type' }).map((list) =>
    within(list)
      .getAllByRole('listitem')
      .map((row) => row.textContent),
  )

describe('FilesByType', () => {
  // mixedReport: src/config.ts (+10 −2), src/hash.ts (+4 −4), src/users/password.ts (+3 −0) and
  // auth.config.ts (+1 −0) are Backend (no known tool's config, S8-C25); docs/example.ts (+2 −1)
  // is Docs.
  it('shows one row per type: label, number of files, lines', () => {
    render(<FilesByType analysis={mixedReport().analysis} />)

    expect(rows().map((row) => row.textContent)).toEqual([
      'Backend4 filesLines: +18 −6',
      'Docs1 fileLines: +2 −1',
    ])
  })

  it("says 'file' and 'Lines:' to screen readers, and hides both visually", () => {
    render(<FilesByType analysis={mixedReport().analysis} />)
    const [backend, docs] = rows()

    expect(within(backend).getByText('Lines:')).toHaveClass('sr-only')
    expect(within(backend).getByText('files')).toHaveClass('sr-only')
    expect(within(docs).getByText('file')).toHaveClass('sr-only')
  })

  it('stripes its rows with the shared row style', () => {
    render(<FilesByType analysis={mixedReport().analysis} />)

    expect(FILE_TYPE_ROW).toContain('odd:bg-inset')
    for (const row of rows()) {
      expect(row).toHaveClass(...FILE_TYPE_ROW.split(' '))
    }
  })

  it('renders nothing with no changed files', () => {
    const { container, rerender } = render(<FilesByType analysis={buildAnalysis([])} />)
    expect(container).toBeEmptyDOMElement()

    rerender(<FilesByType analysis={buildAnalysis([UNSCANNED.unchanged])} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('FilesByType in the results', () => {
  it("adds up to the 'Changed files (n)' heading, with unchanged and unscanned files", () => {
    const files = [...Object.values(FILES), UNSCANNED.binary, UNSCANNED.unchanged]
    render(<PRResults report={buildReport(files)} loading={false} />)
    // One copy per column, one of them hidden (S7.4-T1); both add up the same.
    const cards = screen
      .getAllByRole('heading', { name: 'Files by type' })
      .map((heading) => heading.closest('section') as HTMLElement)
    expect(cards).toHaveLength(2)
    for (const copy of cards) {
      const counts = within(copy)
        .getAllByRole('listitem')
        .map((row) => Number.parseInt(row.children[1].textContent ?? '', 10))
      expect(counts.reduce((a, b) => a + b, 0)).toBe(6)
    }
    expect(screen.getByRole('heading', { name: 'Changed files (6)' })).toBeInTheDocument()
  })

  it('shows for a PR with no findings', () => {
    render(<PRResults report={cleanReport()} loading={false} />)

    expect(rowsPerCopy()).toEqual([['Docs1 fileLines: +2 −1'], ['Docs1 fileLines: +2 −1']])
  })

  it('has no card for a PR with no changed files', () => {
    render(<PRResults report={buildReport([UNSCANNED.unchanged])} loading={false} />)

    expect(card()).toBeUndefined()
    expect(screen.getByRole('heading', { name: 'Risk indicators' })).toBeInTheDocument()
  })
})
