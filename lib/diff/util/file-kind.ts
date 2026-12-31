import { FIXTURE_FOLDER, TEST_FILE_NAME, TEST_FOLDER, TOOL_CONFIG_FILE } from '../regex/file-kind'

// What kind of file a path is, by the one definition every feature uses (S8-C25, the user,
// 2026-12-31). Features skip `isSkipped` files: review size, blast radius, the code rules and
// "Ask Claude". R03 still checks every file for token formats, and R05 is about removed tests.

/** A file in a test folder, or a `.test.` or `.spec.` file. */
export const isTest = (filename: string): boolean =>
  TEST_FOLDER.test(filename) || TEST_FILE_NAME.test(filename)

/** A file in a fixture folder. */
export const isFixture = (filename: string): boolean => FIXTURE_FOLDER.test(filename)

/** Test code: a test or a fixture. */
export const isTestOrFixture = (filename: string): boolean =>
  isTest(filename) || isFixture(filename)

/** A tool's config or rc file, such as `vite.config.ts`, `.eslintrc.js` or `tsconfig.json`. */
export const isToolConfig = (filename: string): boolean => TOOL_CONFIG_FILE.test(filename)

/** A file the features skip: test code or a tool's config. */
export const isSkipped = (filename: string): boolean =>
  isTestOrFixture(filename) || isToolConfig(filename)
