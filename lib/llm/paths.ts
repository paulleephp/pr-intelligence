// Which files "Ask Claude" may send (S7-T1): JS/TS code only, never tests, fixtures or tool
// config (the files every feature skips, S8-C25), and never `.env*` or migration files. This
// file owns every path decision; decide.ts asks isSendableFile, and the message builders ask it
// again for the file list and other files.
import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import { ENV_FILE_PATTERN, MIGRATION_PATHS } from '@/lib/diff/regex/paths'
import { basename } from '@/lib/diff/util/changed-file'
import { isTestOrFixture, isToolConfig } from '@/lib/diff/util/file-kind'

/**
 * A `.env*`, tool config or migration path: never sent. The eval's Part 1 counts with this
 * alone; its counts were the same after S8-C25 widened config to every known tool. Schema files
 * aren't left out (user, 2026-12-28).
 */
export const isEnvConfigOrMigration = (filename: string): boolean => {
  const name = basename(filename).toLowerCase()
  const path = `/${filename.toLowerCase()}`
  return (
    ENV_FILE_PATTERN.test(name) ||
    isToolConfig(filename) ||
    MIGRATION_PATHS.some((pattern) => pattern.test(path))
  )
}

/**
 * A file whose name and code may go in the prompt: JS/TS, not test code, not a never-sent path.
 * Together these are the files every feature skips (isSkipped), plus env and migration files.
 */
export const isSendableFile = (filename: string): boolean =>
  JS_TS_FILE_PATTERN.test(filename) &&
  !isTestOrFixture(filename) &&
  !isEnvConfigOrMigration(filename)
