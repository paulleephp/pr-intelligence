import { TEST_FILE_PATTERNS, TEST_PATHS } from '../regex/paths'

export const isTestPath = (filename: string): boolean => {
  const path = `/${filename.toLowerCase()}`
  return TEST_PATHS.some((pattern) => pattern.test(path))
}

export const isTestFile = (filename: string): boolean =>
  TEST_FILE_PATTERNS.some((pattern) => pattern.test(filename))
