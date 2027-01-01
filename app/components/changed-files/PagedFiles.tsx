import { useId, useRef, useState } from 'react'
import type { PagedFilesProps } from '@/types/ui/changed-files'
import { describeShowing, pageOfFiles, showsFilePager } from '../_lib/file-pages'
import { FilesList, FilesTable } from './FileRows'
import { FileSearch } from './FileSearch'
import { FilesPager } from './FilesPager'
import { NoFileMatch } from './NoFileMatch'

/**
 * More than one page of changed files: the search, the page of rows and the pager, all in the
 * browser. A new search goes back to page 1; a page change moves the focus to the heading,
 * which brings the top of the list into view.
 */
export function PagedFiles({ rows, headingRef }: PagedFilesProps) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const shown = pageOfFiles(rows, query, page)

  const search = (next: string) => {
    setQuery(next)
    setPage(1)
  }

  const clear = () => {
    search('')
    inputRef.current?.focus()
  }

  const turnPage = (next: number) => {
    setPage(next)
    headingRef.current?.focus()
  }

  return (
    <>
      <FileSearch
        query={query}
        onQueryChange={search}
        onClear={clear}
        showing={describeShowing(shown, query)}
        listId={listId}
        inputRef={inputRef}
      />
      {shown.matched === 0 ? (
        <NoFileMatch listId={listId} onClear={clear} />
      ) : (
        <div id={listId}>
          <FilesTable rows={shown.rows} />
          <FilesList rows={shown.rows} />
        </div>
      )}
      {showsFilePager(shown.matched) && (
        <FilesPager page={shown.page} pageCount={shown.pageCount} onPageChange={turnPage} />
      )}
    </>
  )
}
