import type { ReviewLines, ReviewSize } from '@/lib/types/diff/review-size'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { REVIEW_SIZE_BANDS } from './constants/review-size'
import { JS_TS_FILE_PATTERN } from './regex/file'
import { TRAILING_COMMA } from './regex/formatting'
import { FILE_HEADER } from './regex/patch'
import {
  CONFIG_FILE,
  FIXTURE_OR_MOCK_FOLDER,
  LOCALE_FOLDER,
  STORIES_FILE,
} from './regex/review-size'
import { basename } from './util/changed-file'
import { isExcludedFromCount } from './util/counted-file'
import { isTestPath } from './util/test-path'

const HUNK_HEADER = '@@'

// What counts (S7-T26, user 2026-12-12): JS/TS lines added plus deleted, without generated files,
// tests (the R05 paths), fixtures, mocks, locale files, tool config files and stories.
const isCounted = (file: ChangedFile): boolean => {
  const { filename, patch } = file
  return (
    Boolean(patch) &&
    JS_TS_FILE_PATTERN.test(filename) &&
    !isExcludedFromCount(file) &&
    !isTestPath(filename) &&
    !FIXTURE_OR_MOCK_FOLDER.test(filename) &&
    !LOCALE_FOLDER.test(filename) &&
    !CONFIG_FILE.test(basename(filename)) &&
    !STORIES_FILE.test(filename)
  )
}

// Equal once whitespace, quote style, semicolons and trailing commas are ignored.
const normalize = (line: string): string =>
  line.replace(/\s+/g, '').replaceAll('"', "'").replaceAll(';', '').replace(TRAILING_COMMA, '')

// A deleted and an added line in the same hunk that normalize the same are a formatting change.
const countHunk = (added: string[], removed: string[]): number => {
  const unpaired = new Map<string, number>()
  for (const line of removed) {
    const key = normalize(line)
    unpaired.set(key, (unpaired.get(key) ?? 0) + 1)
  }
  let pairs = 0
  for (const line of added) {
    const key = normalize(line)
    const left = unpaired.get(key) ?? 0
    if (left === 0) continue
    unpaired.set(key, left - 1)
    pairs++
  }
  return added.length + removed.length - 2 * pairs
}

export const countPatchLines = (patch: string): number => {
  let total = 0
  let added: string[] = []
  let removed: string[] = []

  for (const line of patch.split('\n')) {
    if (line.startsWith(HUNK_HEADER)) {
      total += countHunk(added, removed)
      added = []
      removed = []
      continue
    }
    if (FILE_HEADER.test(line)) continue
    if (line.startsWith('+')) {
      added.push(line.slice(1))
    } else if (line.startsWith('-')) {
      removed.push(line.slice(1))
    }
  }
  return total + countHunk(added, removed)
}

export const countReviewLines = (files: ChangedFile[]): ReviewLines =>
  new Map(files.filter(isCounted).map(({ filename, patch }) => [filename, countPatchLines(patch)]))

export const getReviewSize = (reviewLines: ReviewLines): ReviewSize => {
  let lines = 0
  for (const count of reviewLines.values()) lines += count
  const band = REVIEW_SIZE_BANDS.find(({ from }) => lines >= from)
  return { lines, severity: band?.severity ?? null }
}
