// Which files "Ask Claude" may send (S7-T1): JS/TS code only, never tests or fixtures, and never
// `.env*`, config or migration files. This file owns every path decision; decide.ts asks
// isSendableFile, and the message builders ask it again for the file list and other files.
import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import {
  ANY_CONFIG_FILE,
  CONFIG_FILE_PATTERNS,
  ENV_FILE_PATTERN,
  MIGRATION_PATHS,
} from '@/lib/diff/regex/paths'
import { basename } from '@/lib/diff/util/changed-file'
import { isTestFile, isTestPath } from '@/lib/diff/util/test-path'

const matchesAny = (value: string, patterns: readonly RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(value))

/**
 * A `.env*`, named config (tsconfig, webpack, next, Dockerfile, .npmrc) or migration path, with
 * the patterns files-to-review.ts uses. The eval's Part 1 counted with this alone. Schema files
 * aren't left out (user, 2026-12-28).
 */
export const isEnvConfigOrMigration = (filename: string): boolean => {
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

/** A path that's never sent: the named ones above, or any tool's `*.config.*` or `.*rc` file. */
export const isNeverSentPath = (filename: string): boolean =>
  isEnvConfigOrMigration(filename) || ANY_CONFIG_FILE.test(filename)

/** A file whose name and code may go in the prompt: JS/TS, not a test, not a never-sent path. */
export const isSendableFile = (filename: string): boolean =>
  JS_TS_FILE_PATTERN.test(filename) && !isTestCode(filename) && !isNeverSentPath(filename)
