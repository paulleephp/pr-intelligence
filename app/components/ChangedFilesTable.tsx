import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { ChangedFilesTableProps } from '@/types/ui/components'
import type { ChangedFileRow } from '@/types/ui/report'
import { countAuthChecks } from './_lib/auth-checks'
import { isUnchangedFile } from './_lib/change-summary'
import { FALLBACK_FILE_TYPE } from './_lib/file-display'
import { severityRank } from './_lib/severity'
import { CARD, CARD_TITLE } from './_lib/surfaces'
import { FilesList, FilesTable } from './changed-files/FileRows'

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

export function ChangedFilesTable({ analysis }: ChangedFilesTableProps) {
  const rows = toRows(analysis)

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Changed files ({rows.length})</h2>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-faint">No changed files found</p>
      ) : (
        <>
          <FilesTable rows={rows} />
          <FilesList rows={rows} />
        </>
      )}
    </section>
  )
}
