import { BLAST_RADIUS_LEVELS } from '@/lib/schemas/constants'
import type {
  BlastRadius,
  BlastRadiusFileCount,
  BlastRadiusLargestFile,
  BlastRadiusLevel,
  BlastRadiusSpread,
  BlastRadiusTests,
  LevelThresholds,
} from '@/lib/types/diff/blast-radius'
import type { ReviewLines } from '@/lib/types/diff/review-size'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import {
  CONTAINER_FOLDERS,
  FILE_COUNT_THRESHOLDS,
  LARGEST_FILE_THRESHOLDS,
  ROOT_MODULE,
  SPREAD_THRESHOLDS,
  TEST_SIGNAL_STATUSES,
} from './constants/blast-radius'
import { DOCS_PATTERNS } from './regex/blast-radius'
import { JS_TS_FILE_PATTERN } from './regex/file'
import { countReviewLines } from './review-size'
import { hasNoContentChange } from './util/changed-file'
import { isExcludedFromCount } from './util/counted-file'
import { isFixture, isSkipped, isTest, isToolConfig } from './util/file-kind'

const matchesAny = (patterns: readonly RegExp[], filename: string): boolean =>
  patterns.some((pattern) => pattern.test(filename))

const isExcludedFromSpread = (filename: string): boolean =>
  isSkipped(filename) || matchesAny(DOCS_PATTERNS, filename)

const byCaseInsensitiveName = (a: string, b: string): number =>
  a.toLowerCase().localeCompare(b.toLowerCase())

const toLevel = (value: number, { contained, moderate }: LevelThresholds): BlastRadiusLevel => {
  if (value <= contained) return 'contained'

  return value <= moderate ? 'moderate' : 'wide'
}

const higherLevel = (a: BlastRadiusLevel, b: BlastRadiusLevel): BlastRadiusLevel =>
  BLAST_RADIUS_LEVELS.indexOf(a) >= BLAST_RADIUS_LEVELS.indexOf(b) ? a : b

export const getModule = (filename: string): string => {
  const folders = filename.split('/').slice(0, -1)
  const [first, second] = folders
  if (!first) return ROOT_MODULE

  const isContainer = CONTAINER_FOLDERS.has(first.toLowerCase())
  return isContainer && second ? `${first}/${second}` : first
}

const getFileCount = (files: ChangedFile[], countedFiles: ChangedFile[]): BlastRadiusFileCount => {
  const counted = countedFiles.length
  const excluded = files.length - counted
  const level = toLevel(counted, FILE_COUNT_THRESHOLDS)
  return { counted, excluded, level }
}

const getSpread = (countedFiles: ChangedFile[]): BlastRadiusSpread => {
  const spreadFiles = countedFiles.filter(({ filename }) => !isExcludedFromSpread(filename))
  const moduleByKey = new Map<string, string>()
  for (const { filename } of spreadFiles) {
    const module = getModule(filename)
    const key = module.toLowerCase()
    if (!moduleByKey.has(key)) moduleByKey.set(key, module)
  }
  const modules = [...moduleByKey.values()].sort(byCaseInsensitiveName)
  const level = toLevel(modules.length, SPREAD_THRESHOLDS)
  return { modules, level }
}

// Ties go to the first name in case-insensitive order, so the pick doesn't depend on file order.
const getLargestFile = (reviewLines: ReviewLines): BlastRadiusLargestFile | null => {
  let largest: { filename: string; lines: number } | null = null
  for (const [filename, lines] of reviewLines) {
    const isLarger =
      !largest ||
      lines > largest.lines ||
      (lines === largest.lines && byCaseInsensitiveName(filename, largest.filename) < 0)
    if (isLarger) largest = { filename, lines }
  }
  if (!largest || largest.lines === 0) return null

  return { ...largest, level: toLevel(largest.lines, LARGEST_FILE_THRESHOLDS) }
}

const getTests = (files: ChangedFile[]): BlastRadiusTests => {
  const jsTsFiles = files.filter(
    (file) =>
      TEST_SIGNAL_STATUSES.includes(file.status) &&
      JS_TS_FILE_PATTERN.test(file.filename) &&
      !isFixture(file.filename) &&
      !isToolConfig(file.filename) &&
      !hasNoContentChange(file),
  )
  const testFiles = jsTsFiles.filter(({ filename }) => isTest(filename)).length
  const sourceFiles = jsTsFiles.length - testFiles

  if (sourceFiles === 0) return { state: 'no-source-changes', sourceFiles, testFiles }

  const state = testFiles === 0 ? 'no-tests' : 'tests-changed'
  return { state, sourceFiles, testFiles }
}

export const getBlastRadius = (
  files: ChangedFile[],
  reviewLines: ReviewLines = countReviewLines(files),
): BlastRadius => {
  const countedFiles = files.filter((file) => !isExcludedFromCount(file))
  const fileCount = getFileCount(files, countedFiles)
  const spread = getSpread(countedFiles)
  const largestFile = getLargestFile(reviewLines)
  const tests = getTests(files)
  const levels: BlastRadiusLevel[] = [
    fileCount.level,
    spread.level,
    largestFile?.level ?? 'contained',
  ]
  const level = levels.reduce(higherLevel)
  return { level, fileCount, spread, largestFile, tests }
}
