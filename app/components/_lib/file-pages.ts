import type { FilePage } from '@/types/ui/changed-files'
import type { ChangedFileRow } from '@/types/ui/report'
import { pluralize } from './format'

/** Rows on one page of Changed files. */
export const FILES_PER_PAGE = 20

/** The search shows above one page of files, and stays while fewer match. */
export const showsFileSearch = (total: number): boolean => total > FILES_PER_PAGE

/** The pager shows when the matches don't fit on one page. */
export const showsFilePager = (matched: number): boolean => matched > FILES_PER_PAGE

// The typed search, ready to compare: spaces typed around it dropped, in lower case. Paths
// have no such spaces, so a file name only needs the lower case (matchesSearch).
const toSearchText = (query: string): string => {
  const trimmed = query.trim()
  return trimmed.toLowerCase()
}

// Any part of the path, in any case. An empty search matches every file.
const matchesSearch = (filename: string, searchText: string): boolean => {
  const path = filename.toLowerCase()
  return path.includes(searchText)
}

/** The matching rows, in their order, and the slice for one page. */
export function pageOfFiles(rows: ChangedFileRow[], query: string, page: number): FilePage {
  const searchText = toSearchText(query)
  const matches = rows.filter((row) => matchesSearch(row.filename, searchText))
  const pageCount = Math.max(1, Math.ceil(matches.length / FILES_PER_PAGE))
  const current = Math.min(Math.max(page, 1), pageCount)
  const start = (current - 1) * FILES_PER_PAGE
  const pageRows = matches.slice(start, start + FILES_PER_PAGE)
  const first = pageRows.length === 0 ? 0 : start + 1

  return {
    rows: pageRows,
    matched: matches.length,
    page: current,
    pageCount,
    first,
    last: start + pageRows.length,
  }
}

/** "Showing 21–40 of 143 files", "… matching “auth”", or "No file matches “paymnt”". */
export function describeShowing({ matched, first, last }: FilePage, query: string): string {
  const search = query.trim()
  if (matched === 0) return `No file matches “${search}”`

  const range = first === last ? `${first}` : `${first}–${last}`
  const matching = search ? ` matching “${search}”` : ''
  return `Showing ${range} of ${pluralize(matched, 'file')}${matching}`
}
