// What never reaches Claude (S7-T1): migration, `.env*` and config paths, test files, and any text
// a secret detector matches, comment lines included, since they're sent too.

import { SECRET_SCAN_LINE_LIMIT } from '@/lib/diff/constants/secret/line-filters'
import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import {
  ANY_CONFIG_FILE,
  CONFIG_FILE_PATTERNS,
  ENV_FILE_PATTERN,
  MIGRATION_PATHS,
} from '@/lib/diff/regex/paths'
import { hasAnySecret } from '@/lib/diff/secret'
import { basename } from '@/lib/diff/util/changed-file'
import { isTestFile, isTestPath } from '@/lib/diff/util/test-path'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { PatchLine } from '@/lib/types/llm/message'

const matchesAny = (value: string, patterns: readonly RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(value))

// Migration, `.env*` and production-config paths, with the patterns files-to-review.ts uses.
// Schema files aren't excluded (user, 2026-12-28).
export const isExcludedPath = (filename: string): boolean => {
  const name = basename(filename).toLowerCase()
  return (
    ENV_FILE_PATTERN.test(name) ||
    matchesAny(name, CONFIG_FILE_PATTERNS) ||
    matchesAny(`/${filename.toLowerCase()}`, MIGRATION_PATHS)
  )
}

/** A test or fixture file, by its path or its name. */
export const isTestCode = (filename: string): boolean =>
  isTestPath(filename) || isTestFile(filename)

/** Non-test JS/TS code, without config, `.env` or migration paths: what may be sent. */
export const isListed = ({ filename }: { filename: string }): boolean =>
  JS_TS_FILE_PATTERN.test(filename) &&
  !isTestCode(filename) &&
  !isExcludedPath(filename) &&
  !ANY_CONFIG_FILE.test(filename)

/** Whether a line is too long for the secret scan to read whole. */
export const hasLongLine = (lines: PatchLine[]): boolean =>
  lines.some(({ text }) => text.length - 1 > SECRET_SCAN_LINE_LIMIT)

/**
 * Every line is scanned as if added, comments included, so removed and context lines count. The
 * scan reads only a line's first SECRET_SCAN_LINE_LIMIT characters, so a longer line counts as a
 * possible secret rather than going out partly unscanned (banh-mi, #281).
 */
export const hasSecret = (lines: PatchLine[], filename: string): boolean => {
  if (hasLongLine(lines)) return true
  const hunks: DiffHunks = {
    added: lines.map(({ text }) => text.slice(1)),
    removed: [],
    context: [],
  }
  return hasAnySecret(hunks, filename)
}

/** The PR's title or description, line by line, through the same detectors as the snippet. */
export const textHasSecret = (text: string, filename: string): boolean =>
  hasSecret(
    text
      .split('\n')
      .map((line): PatchLine => ({ text: `+${line}`, marker: '+', newLine: 0, hunk: 0 })),
    filename,
  )
