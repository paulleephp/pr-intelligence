/**
 * Changed files above 20 files: a page of 20 rows, a "Find a file" search, a "Showing" line and a
 * Previous and Next pager, all in the browser. The page and count logic: file-pages.test.ts.
 */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { ChangedFilesTable } from '../ChangedFilesTable'
import { buildAnalysis, FILES } from './report-fixtures'

/** `count` clean files named src/f01.ts, src/f02.ts and so on: all "None", so in name order. */
const getFiles = (count: number): ChangedFile[] =>
  Array.from({ length: count }, (_, i) => ({
    ...FILES.clean,
    filename: `src/f${String(i + 1).padStart(2, '0')}.ts`,
  }))

const renderFiles = (count: number) => {
  const user = userEvent.setup()
  render(<ChangedFilesTable analysis={buildAnalysis(getFiles(count))} />)

  return user
}

// happy-dom has no CSS, so the phone list is in the DOM too; these read the desktop table.
const getShownNames = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

const getNames = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `src/f${String(from + i).padStart(2, '0')}.ts`)

const getSearch = () => screen.getByRole('searchbox', { name: 'Find a file' })
const getPager = () => screen.getByRole('navigation', { name: 'Changed files pages' })
const getPagerButton = (name: 'Previous' | 'Next') =>
  within(getPager()).getByRole('button', { name })

describe('Changed files with 20 files or fewer', () => {
  it('shows every row, with no search, "Showing" line or pager', () => {
    renderFiles(20)

    expect(getShownNames()).toEqual(getNames(1, 20))
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Changed files (20)' })).not.toHaveAttribute(
      'tabindex',
    )
  })
})

describe('Changed files with more than 20 files', () => {
  it('shows the first 20 rows, the search, the "Showing" line and the pager', () => {
    renderFiles(45)

    expect(getShownNames()).toEqual(getNames(1, 20))
    expect(getSearch()).toHaveValue('')
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1–20 of 45 files')
    expect(within(getPager()).getByText('Page 1 of 3')).toBeInTheDocument()
  })

  // At an end the button stays in the tab order, aria-disabled, and says why.
  it('keeps Previous on page 1 aria-disabled, described by the page, doing nothing', async () => {
    const user = renderFiles(45)
    const previous = getPagerButton('Previous')

    expect(previous).toHaveAttribute('aria-disabled', 'true')
    expect(previous).not.toHaveAttribute('disabled')
    expect(previous).toHaveAccessibleDescription('Page 1 of 3')
    expect(getPagerButton('Next')).not.toHaveAttribute('aria-disabled')

    await user.click(previous)
    expect(getShownNames()).toEqual(getNames(1, 20))
  })

  it('shows the next 20 on Next and moves the focus to the heading', async () => {
    const user = renderFiles(45)

    await user.click(getPagerButton('Next'))

    expect(getShownNames()).toEqual(getNames(21, 40))
    expect(screen.getByRole('status')).toHaveTextContent('Showing 21–40 of 45 files')
    expect(screen.getByRole('heading', { name: 'Changed files (45)' })).toHaveFocus()
  })

  it('ends on the last 5 rows, with Next aria-disabled there', async () => {
    const user = renderFiles(45)

    await user.click(getPagerButton('Next'))
    await user.click(getPagerButton('Next'))
    await user.click(getPagerButton('Next'))

    expect(getShownNames()).toEqual(getNames(41, 45))
    expect(getPagerButton('Next')).toHaveAttribute('aria-disabled', 'true')
    expect(getPagerButton('Next')).toHaveAccessibleDescription('Page 3 of 3')
    expect(getPagerButton('Previous')).not.toHaveAttribute('aria-disabled')
  })

  // At an end the button does nothing at all: the focus stays on it, not on the heading.
  it('leaves the focus on Next when it is pressed on the last page', async () => {
    const user = renderFiles(45)
    for (let i = 0; i < 2; i++) await user.click(getPagerButton('Next'))

    await user.click(getPagerButton('Next'))

    expect(getPagerButton('Next')).toHaveFocus()
    expect(getShownNames()).toEqual(getNames(41, 45))
  })
})

describe('the Changed files search', () => {
  it('filters as you type, back on page 1, with no pager when the matches fit', async () => {
    const user = renderFiles(45)
    await user.click(getPagerButton('Next'))

    await user.type(getSearch(), 'F4')

    expect(getShownNames()).toEqual(getNames(40, 45))
    expect(screen.getByRole('status')).toHaveTextContent('Showing 1–6 of 6 files matching “F4”')
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  // Every file matches "src", so only the new search, not the page count, brings back page 1.
  it('goes back to page 1 on a new search that still needs the pages', async () => {
    const user = renderFiles(45)
    await user.click(getPagerButton('Next'))

    await user.type(getSearch(), 'src')

    expect(getShownNames()).toEqual(getNames(1, 20))
    expect(within(getPager()).getByText('Page 1 of 3')).toBeInTheDocument()
  })

  it('says no file matches, with no list or pager, and Clear search brings them back', async () => {
    const user = renderFiles(45)
    await user.type(getSearch(), 'paymnt')

    expect(screen.getByRole('status')).toHaveTextContent('No file matches “paymnt”')
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('navigation')).toBeNull()
    // The box's own Clear and the empty state's button share the name.
    const clearButtons = screen.getAllByRole('button', { name: 'Clear search' })
    expect(clearButtons).toHaveLength(2)

    await user.click(clearButtons[1])

    expect(getSearch()).toHaveValue('')
    expect(getSearch()).toHaveFocus()
    expect(getShownNames()).toEqual(getNames(1, 20))
  })

  it('empties the search on Esc', async () => {
    const user = renderFiles(45)
    await user.type(getSearch(), 'f4')

    await user.keyboard('{Escape}')

    expect(getSearch()).toHaveValue('')
    expect(getShownNames()).toEqual(getNames(1, 20))
  })
})
