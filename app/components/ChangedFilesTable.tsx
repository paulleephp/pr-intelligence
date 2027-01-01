import { useId, useRef } from 'react'
import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { PagedFilesProps } from '@/types/ui/changed-files'
import type { ChangedFilesTableProps } from '@/types/ui/components'
import type { ChangedFileRow } from '@/types/ui/report'
import { countAuthChecks } from './_lib/auth-checks'
import { isUnchangedFile } from './_lib/change-summary'
import { cn } from './_lib/cn'
import { FALLBACK_FILE_TYPE } from './_lib/file-display'
import { showsFileSearch } from './_lib/file-pages'
import { severityRank } from './_lib/severity'
import { CARD, CARD_TITLE } from './_lib/surfaces'
import { FilesList, FilesTable } from './changed-files/FileRows'
import { PagedFiles } from './changed-files/PagedFiles'

const toRows = ({ changedFiles, analysis }: PRAnalysisResponse): ChangedFileRow[] => {
  const unscanned = new Map(analysis.unscannedFiles.map((f) => [f.filename, f.reason]))
  const visibleFiles = changedFiles.filter((file) => !isUnchangedFile(file))
  const rows: ChangedFileRow[] = visibleFiles.map(({ filename, status, additions, deletions }) => ({
    filename,
    status,
    additions,
    deletions,
    type: analysis.fileTypes[filename] ?? FALLBACK_FILE_TYPE,
    severity: analysis.aggregate.fileSeverity[filename] ?? 'none',
    unscannedReason: unscanned.get(filename) ?? null,
    authChecks: countAuthChecks(analysis.aggregate.findings, filename),
  }))
  return rows.sort(
    (a, b) =>
      severityRank(a.severity) - severityRank(b.severity) || a.filename.localeCompare(b.filename),
  )
}

// With pages, the heading takes the focus after a page change (tabindex -1), with a ring.
const HEADING_FOCUS =
  'focus-visible:rounded-[2px] focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-4'

function FileListBody({ rows, headingRef }: PagedFilesProps) {
  if (rows.length === 0) {
    return <p className="py-8 text-center text-faint">No changed files found</p>
  }

  if (showsFileSearch(rows.length)) return <PagedFiles rows={rows} headingRef={headingRef} />

  return (
    <>
      <FilesTable rows={rows} />
      <FilesList rows={rows} />
    </>
  )
}

/** Every changed file, by severity then path; above 20, in pages with a search. */
export function ChangedFilesTable({ analysis }: ChangedFilesTableProps) {
  const rows = toRows(analysis)
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const paged = showsFileSearch(rows.length)

  return (
    <section aria-labelledby={headingId} className={CARD}>
      <h2
        ref={headingRef}
        id={headingId}
        tabIndex={paged ? -1 : undefined}
        className={cn(CARD_TITLE, paged && HEADING_FOCUS)}
      >
        Changed files ({rows.length})
      </h2>
      <FileListBody rows={rows} headingRef={headingRef} />
    </section>
  )
}
