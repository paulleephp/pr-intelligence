/**
 * app/components/_lib/file-pages.ts: the Changed files search and pages, worked out in the
 * browser from the rows the card already has. The card itself: ChangedFilesTable.pages.test.tsx.
 */
import { describe, expect, it } from 'vitest'
import type { ChangedFileRow } from '@/types/ui/report'
import {
  describeShowing,
  FILES_PER_PAGE,
  pageOfFiles,
  showsFilePager,
  showsFileSearch,
} from '../_lib/file-pages'

const getRow = (filename: string): ChangedFileRow => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 0,
  type: 'backend',
  severity: 'none',
  unscannedReason: null,
})

/** `count` rows named src/f01.ts, src/f02.ts and so on, in that order. */
const getRows = (count: number): ChangedFileRow[] =>
  Array.from({ length: count }, (_, i) => getRow(`src/f${String(i + 1).padStart(2, '0')}.ts`))

const namesOf = (rows: ChangedFileRow[]) => rows.map((row) => row.filename)

const ROWS_45 = getRows(45)

describe('pageOfFiles', () => {
  it('gives the first 20 rows, in their order, on page 1', () => {
    const page = pageOfFiles(ROWS_45, '', 1)

    expect(namesOf(page.rows)).toEqual(namesOf(ROWS_45.slice(0, 20)))
    expect(page).toMatchObject({ matched: 45, page: 1, pageCount: 3, first: 1, last: 20 })
  })

  it('gives rows 21 to 40 on page 2, and the last 5 on page 3', () => {
    expect(pageOfFiles(ROWS_45, '', 2)).toMatchObject({ first: 21, last: 40, page: 2 })
    expect(namesOf(pageOfFiles(ROWS_45, '', 3).rows)).toEqual(namesOf(ROWS_45.slice(40)))
  })

  it.each([
    ['below 1', 0, 1],
    ['past the last page', 9, 3],
  ])('keeps a page %s within the pages', (_, asked, shown) => {
    expect(pageOfFiles(ROWS_45, '', asked).page).toBe(shown)
  })

  it('matches any part of the path, in any case, and keeps the order', () => {
    const rows = [getRow('src/auth/Session.ts'), getRow('lib/util.ts'), getRow('SESSION.md')]

    expect(namesOf(pageOfFiles(rows, 'session', 1).rows)).toEqual([
      'src/auth/Session.ts',
      'SESSION.md',
    ])
    expect(namesOf(pageOfFiles(rows, 'H/SES', 1).rows)).toEqual(['src/auth/Session.ts'])
  })

  it('ignores spaces around the search, and matches every file with none', () => {
    expect(pageOfFiles(ROWS_45, '  f4  ', 1).matched).toBe(6) // f40 to f45
    expect(pageOfFiles(ROWS_45, '   ', 1).matched).toBe(45)
  })

  // The component asks for page 1 on a new search; a page past the matches is kept in range.
  it('counts the pages of the matches only', () => {
    const page = pageOfFiles(ROWS_45, 'f4', 3)

    expect(page).toMatchObject({ matched: 6, page: 1, pageCount: 1, first: 1, last: 6 })
  })

  it('gives page 1 of 1, with no rows, when nothing matches', () => {
    expect(pageOfFiles(ROWS_45, 'paymnt', 2)).toEqual({
      rows: [],
      matched: 0,
      page: 1,
      pageCount: 1,
      first: 0,
      last: 0,
    })
  })
})

describe('describeShowing', () => {
  it.each([
    ['', 1, 'Showing 1–20 of 45 files'],
    ['', 3, 'Showing 41–45 of 45 files'],
    [' f4 ', 1, 'Showing 1–6 of 6 files matching “f4”'],
    ['f45', 1, 'Showing 1 of 1 file matching “f45”'],
    [' paymnt ', 1, 'No file matches “paymnt”'],
  ])('says it for the search "%s" on page %i', (query, page, line) => {
    expect(describeShowing(pageOfFiles(ROWS_45, query, page), query)).toBe(line)
  })
})

describe('when the search and the pager show', () => {
  it(`shows the search above ${FILES_PER_PAGE} files`, () => {
    expect(showsFileSearch(FILES_PER_PAGE)).toBe(false)
    expect(showsFileSearch(FILES_PER_PAGE + 1)).toBe(true)
  })

  it(`shows the pager when more than ${FILES_PER_PAGE} files match`, () => {
    expect(showsFilePager(FILES_PER_PAGE)).toBe(false)
    expect(showsFilePager(FILES_PER_PAGE + 1)).toBe(true)
  })
})
