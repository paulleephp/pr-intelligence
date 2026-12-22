import { PRFileStatus } from '@/lib/diff/constants/file'
import type { PrChangeSummary } from '@/lib/types/diff/summary'
import type { ChangedFileSummary, PRAnalysisResponse, UnscannedFile } from '@/lib/types/pr/metadata'

export const countChangedFiles = ({ filesChanged, filesUnchanged }: PrChangeSummary): number =>
  filesChanged - filesUnchanged

export const isUnchangedFile = ({ status }: ChangedFileSummary): boolean =>
  status === PRFileStatus.Unchanged

export const getUnchangedFilenames = (changedFiles: ChangedFileSummary[]): Set<string> => {
  const unchangedFiles = changedFiles.filter(isUnchangedFile)
  return new Set(unchangedFiles.map((file) => file.filename))
}

/** Unscanned files that changed: GitHub sends no patch for unchanged files either. */
export const getUnscannedChangedFiles = ({
  changedFiles,
  analysis,
}: PRAnalysisResponse): UnscannedFile[] => {
  const unchangedFilenames = getUnchangedFilenames(changedFiles)
  return analysis.unscannedFiles.filter((file) => !unchangedFilenames.has(file.filename))
}
