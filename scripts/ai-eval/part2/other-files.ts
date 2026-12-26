// The rest of the PR (S7.2-T19; the user, 2026-12-24): a check removed in one file is often
// replaced in another, such as a new policy file, which has no finding of its own since #228
// doesn't flag added-only checks. So a message lists the PR's JS/TS files, and shows, as context
// only (no id, not scored), the added lines in other files that match our auth patterns.
import { AUTH_PATTERNS } from '@/lib/diff/change-detection'
import { AUTH_CHECK_PATTERNS, OPEN_ROUTE_PATTERNS } from '@/lib/diff/regex/auth-check'
import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import { verboseRegex } from '@/lib/diff/regex/verbose'
import { matchLine } from '@/lib/diff/util/line-match'
import { isTestFile, isTestPath } from '@/lib/diff/util/test-path'
import { DATA_FILES_PART2, readJsonl } from '../data-files'
import { hasSecret, isExcludedPath } from '../eligibility'
import { toPatchLines } from '../snippet'
import type { PatchLine } from '../types'
import type { ChangedFileEntry, Snippet } from './types'

/** Diff lines either side of a matching added line in another file. */
export const OTHER_FILE_CONTEXT = 3
/** At most this many lines of context per other file, and this many other files. */
export const MAX_OTHER_FILE_LINES = 40
export const MAX_OTHER_FILES = 10
/** At most this many files in the PR's file list. */
export const MAX_LISTED_FILES = 100

const AUTH_REGEXES = [...AUTH_CHECK_PATTERNS, ...OPEN_ROUTE_PATTERNS]

// Any tool's config or rc file, which the brief leaves out (S7.2-T19), beyond the named ones
// CONFIG_FILE_PATTERNS knows.
//   Matches: `vite.config.ts`, `.eslintrc.js`, `.babelrc`
//   Doesn't match: `src/config.ts`, `src/rc-slider.tsx`  (other-files.test.ts)
const ANY_CONFIG_FILE = verboseRegex`
  (?: ^ | / )                   # the file name starts the path or follows a folder
  (?: [^/]+ \.config \. [^/]+    # name.config.ext
    | \. [^/]*rc (?: \. [^/]+ )? # .namerc, maybe with an extension
  ) $
`

/** One changed file as GitHub listed it; JS/TS files keep their patch. */
export interface PrFile {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
}

/** One line of data/part2-pr-files.jsonl. */
export interface PrFiles {
  source: string
  files: PrFile[]
}

/** Each case PR's changed files, by its URL; hand-written cases have none. */
export const readPrFiles = (): Map<string, PrFile[]> =>
  new Map(readJsonl<PrFiles>(DATA_FILES_PART2.prFiles).map(({ source, files }) => [source, files]))

/** Non-test JS/TS code, without config, `.env` or migration paths, as S7-T1 sends. */
export const isListed = ({ filename }: PrFile): boolean =>
  JS_TS_FILE_PATTERN.test(filename) &&
  !isTestPath(filename) &&
  !isTestFile(filename) &&
  !isExcludedPath(filename) &&
  !ANY_CONFIG_FILE.test(filename)

/** The PR's JS/TS files with their counts, at most MAX_LISTED_FILES, in GitHub's order. */
export const changedFileList = (files: PrFile[]): ChangedFileEntry[] =>
  files
    .filter(isListed)
    .slice(0, MAX_LISTED_FILES)
    .map(({ filename, additions, deletions }) => ({ file: filename, additions, deletions }))

const matchesAuth = ({ marker, text }: PatchLine): boolean =>
  marker === '+' && matchLine(text.slice(1), AUTH_PATTERNS, AUTH_REGEXES) !== null

// The matching added lines with OTHER_FILE_CONTEXT lines either side, merged, within one hunk
// each, capped at MAX_OTHER_FILE_LINES; @@ headers kept. Null when nothing matches.
const contextOf = (patch: string): { lines: PatchLine[]; text: string } | null => {
  const lines = toPatchLines(patch)
  const headers = patch.split('\n').filter((line) => line.startsWith('@@'))
  const keep = new Set<number>()
  lines.forEach((line, index) => {
    if (!matchesAuth(line)) return
    for (let i = index - OTHER_FILE_CONTEXT; i <= index + OTHER_FILE_CONTEXT; i++)
      if (lines[i]?.hunk === line.hunk) keep.add(i)
  })
  const kept = [...keep].sort((a, b) => a - b).slice(0, MAX_OTHER_FILE_LINES)
  if (kept.length === 0) return null
  const text: string[] = []
  kept.forEach((index, k) => {
    const previous = kept[k - 1]
    const newHunk = previous === undefined || previous !== index - 1
    if (newHunk || lines[previous].hunk !== lines[index].hunk) text.push(headers[lines[index].hunk])
    text.push(lines[index].text)
  })
  return { lines: kept.map((index) => lines[index]), text: text.join('\n') }
}

/** Context from files without a sent finding: added lines matching our auth patterns. */
export const otherFileContext = (files: PrFile[], findingFiles: Set<string>): Snippet[] =>
  files
    .filter((file) => isListed(file) && file.patch && !findingFiles.has(file.filename))
    .flatMap(({ filename, patch = '' }): Snippet[] => {
      const context = contextOf(patch)
      // A possible secret keeps the file's context out; the run goes on.
      if (!context || hasSecret(context.lines, filename)) return []
      return [{ file: filename, text: context.text }]
    })
    .slice(0, MAX_OTHER_FILES)
