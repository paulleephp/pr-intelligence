import type { RefObject } from 'react'
import type { ChangedFileRow } from '@/types/ui/report'

/** One page of the Changed files list, after the file-name search. */
export interface FilePage {
  /** The rows on this page, in the list's order. */
  rows: ChangedFileRow[]
  /** How many files match the search; every file when there's none. */
  matched: number
  /** The page shown, from 1, kept within pageCount. */
  page: number
  /** At least 1, so an empty result is still page 1 of 1. */
  pageCount: number
  /** The first and last row's place among the matches, from 1; both 0 when none match. */
  first: number
  last: number
}

export interface FileRowsProps {
  rows: ChangedFileRow[]
}

export interface FileSearchProps {
  query: string
  onQueryChange: (query: string) => void
  /** The text of the "Showing" line, announced as it changes. */
  showing: string
  onClear: () => void
  listId: string
  inputRef: RefObject<HTMLInputElement | null>
}

export interface PagedFilesProps {
  rows: ChangedFileRow[]
  /** The card heading, which takes the focus after a page change. */
  headingRef: RefObject<HTMLHeadingElement | null>
}

export interface FilesPagerProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

export interface NoFileMatchProps {
  listId: string
  onClear: () => void
}
