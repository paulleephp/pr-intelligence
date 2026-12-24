import type { FileType } from '@/lib/types/diff/file'
import type { FileToReview, FileToReviewKind } from '@/lib/types/diff/files-to-review'
import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type { PRAnalysisResponse, UnscannedFile, UnscannedReason } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metdata'

export interface PRReport {
  metadata: PRMetadata
  analysis: PRAnalysisResponse
}

export interface PRReportState {
  report: PRReport | null
  loading: boolean
  /** The short wait after a result or an error, before the next submit. */
  paused: boolean
  error: string | null
}

export type FileSeverity = PatternSeverity | 'none'

export type SeverityCountMap = Partial<Record<FileSeverity, number>>

export interface SeverityStyle {
  label: string
  badge: string
  /** Dot inside the badge: the mark color, or the badge text on the solid critical badge. */
  badgeDot: string
  dot: string
  bar: string
  text: string
}

export interface ChangedFileRow {
  filename: string
  status: string
  additions: number
  deletions: number
  type: FileType
  severity: FileSeverity
  unscannedReason: UnscannedReason | null
  /** The file's R002 findings (D28's "20 auth checks" hint, from 2). */
  authChecks?: number
}

export interface PRStateStyle {
  label: string
  text: string
}

export type AffectedArea = 'auth' | 'tests' | 'security'

export interface AffectedAreaFile {
  filename: string
  status: string
  severity: FileSeverity
}

export interface AffectedAreaGroup {
  area: AffectedArea
  label: string
  files: AffectedAreaFile[]
}

export interface ModuleSplit {
  shown: string[]
  hidden: string[]
}

/** One row of "Files by type": the changed files of one type and their lines. */
export interface FileTypeRow {
  type: FileType
  files: number
  additions: number
  deletions: number
}

/** A made-up analysis for the landing page's sample (D9). */
interface SampleBase {
  title: string
  /** What the dot that opens it says to screen readers, after "Sample n of 3: ". */
  dotLabel: string
}

export interface SampleWithFindings extends SampleBase {
  kind: 'findings'
  overallSeverity: PatternSeverity
  severityCounts: SeverityCountMap
  filesBySeverity: SeverityCountMap
  /** In no Files by severity bar; listed under it as on a result (S7-T32). */
  unscanned: readonly UnscannedFile[]
}

export interface SampleWithoutFindings extends SampleBase {
  kind: 'no-findings'
  filesChanged: number
  linesChanged: number
}

export type SampleAnalysis = SampleWithFindings | SampleWithoutFindings

/** One file in "Files to look at" (D19): its entries, first kind first. */
export interface LookRow {
  filename: string
  entries: FileToReview[]
}

/** Over 10 files: the files under their first kind (D19). */
export interface LookGroup {
  kind: FileToReviewKind
  label: string
  rows: LookRow[]
}

/** Project info's fields (S7-T9); each is null or empty when GitHub has no value. */
export interface ProjectFacts {
  /** Stars and forks, without the ones GitHub didn't return. */
  counts: { label: string; value: number }[]
  website: { url: string; text: string } | null
  release: { url: string; name: string; date: string | null } | null
  topics: readonly string[]
}

/** D28: a removed line, a route made public (an added `@Public()`), or a changed check's new line. */
export type CheckKind = 'removed' | 'opened' | 'changed'

/** D27: one distinct line of code among a file's R002 checks. */
export interface CheckRow {
  kind: CheckKind
  /** The trimmed evidence, shown once however often it appears. */
  code: string
  /** How many findings share this line of code. */
  count: number
  /** The lowest line number among them, old or new file, for the row order (not shown). */
  firstLine: number
}

/** D27: a file's R002 checks, rows in display order. */
export interface CheckFile {
  filename: string
  counts: Record<CheckKind, number>
  total: number
  rows: CheckRow[]
}
