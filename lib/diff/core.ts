import type { AggregateArgs } from '@/lib/types/diff/aggregator'
import type { PrChangeSummary } from '@/lib/types/diff/summary'
import type { ChangedFile, PRAnalysis, UnscannedReason } from '@/lib/types/pr/metadata'
import { aggregateData } from './aggregator'
import { getBlastRadius } from './blast-radius'
import { getCategoryReport } from './categorize'
import { getCodeReport } from './code'
import { PRFileStatus } from './constants/file'
import { getFileType } from './file-type'
import { getFilesToReview } from './files-to-review'
import { JS_TS_FILE_PATTERN } from './regex/file'
import { countReviewLines, getReviewSize } from './review-size'
import { getSecretsReport } from './secret'
import { isBinaryFile } from './util/is-binary'
import { parsePatch } from './util/parse-patch'

export function summarizePr(changedFiles: ChangedFile[]): PrChangeSummary {
  let totalLinesAdded = 0
  let totalLinesRemoved = 0
  let filesAdded = 0
  let filesRemoved = 0
  let filesUnchanged = 0

  for (const { status, additions, deletions } of changedFiles) {
    totalLinesAdded += additions ?? 0
    totalLinesRemoved += deletions ?? 0

    if (status === PRFileStatus.Added) {
      filesAdded++
    } else if (status === PRFileStatus.Removed || status === PRFileStatus.Deleted) {
      filesRemoved++
    } else if (status === PRFileStatus.Unchanged) {
      filesUnchanged++
    }
  }

  const filesModified = changedFiles.length - filesAdded - filesRemoved - filesUnchanged

  return {
    filesChanged: changedFiles.length,
    totalLinesAdded,
    totalLinesRemoved,
    filesAdded,
    filesRemoved,
    filesModified,
    filesUnchanged,
  }
}

// Only JS/TS files are scanned (S7-T22). A binary or patch-less file keeps that reason.
const getUnscannedReason = ({ patch, filename }: ChangedFile): UnscannedReason | null => {
  if (!patch) {
    return 'no-patch'
  }
  if (isBinaryFile(patch)) {
    return 'binary'
  }
  return JS_TS_FILE_PATTERN.test(filename) ? null : 'not-js-ts'
}

export const analyzeDiff = (changedFiles: ChangedFile[]): PRAnalysis => {
  const unscannedFiles: PRAnalysis['unscannedFiles'] = []
  const secretReports: AggregateArgs['secretReports'] = []
  const categoryReports: AggregateArgs['categoryReports'] = []
  const codeReports: AggregateArgs['codeReports'] = []
  const fileTypes: PRAnalysis['fileTypes'] = {}

  for (const file of changedFiles) {
    const { patch, filename } = file
    fileTypes[filename] = getFileType(filename)
    categoryReports.push(getCategoryReport({ filename, status: file.status }))

    const unscannedReason = getUnscannedReason(file)
    if (unscannedReason) {
      unscannedFiles.push({ filename, reason: unscannedReason })
      continue
    }

    const hunks = parsePatch(patch)
    secretReports.push(getSecretsReport({ hunks, filename }))
    codeReports.push(getCodeReport({ hunks, filename }))
  }

  const reviewLines = countReviewLines(changedFiles)
  const reviewSize = getReviewSize(reviewLines)
  const aggregate = aggregateData({ secretReports, categoryReports, codeReports, reviewSize })
  const blastRadius = getBlastRadius(changedFiles, reviewLines)

  return {
    unscannedFiles,
    filesToReview: getFilesToReview(changedFiles),
    fileTypes,
    reviewSize,
    aggregate,
    blastRadius,
  }
}
