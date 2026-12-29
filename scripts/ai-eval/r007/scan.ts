// S8-C4: what R03 finds in test and fixture files, line by line. The value half is what R03
// reports there today (S7.2-T24); the name half is what it skips there, found by running the
// same line as if the file weren't a test. Nothing here changes the rule.

import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import { getSecretsReport } from '@/lib/diff/secret'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { isTestPath } from '@/lib/diff/util/test-path'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'

/** A changed file as GitHub's listFiles gives it; a file with no patch (binary, too big) is skipped. */
export type SourceFile = { filename: string; patch?: string }

/** One PR's files, from one of the saved sources. */
export type SourcePr = { source: string; pr: string; files: SourceFile[] }

/** value: reported in test files today. name: skipped there, reported elsewhere. */
export type Half = 'value' | 'name'

export type LineFinding = {
  /** Stable across reruns: the PR, the file and the line. */
  key: string
  source: string
  pr: string
  filename: string
  line: number
  half: Half
  /** The rule's message, such as `Potential secret detected: AWS_ACCESS_KEY`. */
  message: string
  /** The added line, cut to CODE_LIMIT characters, for labelling. */
  code: string
}

export const CODE_LIMIT = 300

/** The same file outside any test path, with the same extension, so only the test check differs. */
export const shadowPath = (filename: string): string => {
  const name = filename.split('/').at(-1) ?? filename
  return `shadow/${name.replace(/\.(?:test|spec)\./i, '.')}`
}

export const isScannedTestFile = ({ filename, patch }: SourceFile): boolean =>
  Boolean(patch) && JS_TS_FILE_PATTERN.test(filename) && isTestPath(filename)

const findingsOf = (report: ReturnType<typeof getSecretsReport>): Pattern[] =>
  [report.secret, report.apiKey, report.password, report.ssh].filter((p): p is Pattern => !!p)

// One added line at a time, so each line that matches is listed, not only a file's first.
const lineHunks = (hunks: DiffHunks, index: number): DiffHunks => ({
  added: [hunks.added[index]],
  removed: [],
  context: [],
  addedLineNumbers: [hunks.addedLineNumbers?.[index] ?? 0],
})

const scanLine = (hunks: DiffHunks, filename: string): { half: Half; message: string } | null => {
  const [asTest] = findingsOf(getSecretsReport({ hunks, filename }))
  if (asTest) return { half: 'value', message: asTest.message }
  const [asSource] = findingsOf(getSecretsReport({ hunks, filename: shadowPath(filename) }))
  return asSource ? { half: 'name', message: asSource.message } : null
}

export const scanFile = (pr: Omit<SourcePr, 'files'>, file: SourceFile): LineFinding[] => {
  if (!isScannedTestFile(file)) return []
  const hunks = parsePatch(file.patch ?? '')
  const findings: LineFinding[] = []
  for (const index of hunks.added.keys()) {
    const one = lineHunks(hunks, index)
    const found = scanLine(one, file.filename)
    if (!found) continue
    const line = one.addedLineNumbers?.[0] ?? 0
    findings.push({
      key: `${pr.pr}#${file.filename}:${line}`,
      source: pr.source,
      pr: pr.pr,
      filename: file.filename,
      line,
      ...found,
      code: hunks.added[index].trim().slice(0, CODE_LIMIT),
    })
  }
  return findings
}

export const scanPrs = (prs: readonly SourcePr[]): LineFinding[] =>
  prs.flatMap((pr) => pr.files.flatMap((file) => scanFile(pr, file)))

/** How many test files were scanned, so the counts have a denominator. */
export const countScanned = (prs: readonly SourcePr[]) => {
  const files = prs.flatMap((pr) => pr.files.filter(isScannedTestFile))
  const prsWithTests = prs.filter((pr) => pr.files.some(isScannedTestFile)).length
  const addedLines = files.reduce((sum, f) => sum + parsePatch(f.patch ?? '').added.length, 0)
  return { prs: prs.length, prsWithTests, testFiles: files.length, addedLines }
}
