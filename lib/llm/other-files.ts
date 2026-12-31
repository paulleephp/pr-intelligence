// The rest of the PR (S7.2-T19; the user, 2026-12-24): a check removed in one file is often
// replaced in another, such as a new policy file, which has no finding of its own since #228
// doesn't flag added-only checks. So a message lists the PR's JS/TS files, and shows, as context
// only (no id, not scored), the added lines in other files that match our auth patterns.
import { AUTH_PATTERNS } from '@/lib/diff/change-detection'
import { AUTH_CHECK_PATTERNS, OPEN_ROUTE_PATTERNS } from '@/lib/diff/regex/auth-check'
import { matchLine } from '@/lib/diff/util/line-match'
import type { ChangedFileEntry, PatchLine, PrFile, Snippet } from '@/lib/types/llm/message'
import {
  MAX_LISTED_FILES,
  MAX_OTHER_FILE_LINES,
  MAX_OTHER_FILES,
  OTHER_FILE_CONTEXT,
} from './constants'
import { hunkHeaders, toPatchLines } from './patch-lines'
import { isSendableFile } from './paths'
import { patchMayHoldSecret } from './secret-scan'

const AUTH_REGEXES = [...AUTH_CHECK_PATTERNS, ...OPEN_ROUTE_PATTERNS]

/** The PR's JS/TS files with their counts, at most MAX_LISTED_FILES, in GitHub's order. */
export const changedFileList = (files: PrFile[]): ChangedFileEntry[] => {
  const sendable = files.filter(({ filename }) => isSendableFile(filename))
  const listed = sendable.slice(0, MAX_LISTED_FILES)
  return listed.map(({ filename, additions, deletions }) => ({
    file: filename,
    additions,
    deletions,
  }))
}

const matchesAuth = ({ marker, text }: PatchLine): boolean =>
  marker === '+' && matchLine(text.slice(1), AUTH_PATTERNS, AUTH_REGEXES) !== null

// The matching added lines with OTHER_FILE_CONTEXT lines either side, merged, within one hunk
// each, capped at MAX_OTHER_FILE_LINES; @@ headers kept. Null when nothing matches.
const contextOf = (patch: string): { lines: PatchLine[]; text: string } | null => {
  const lines = toPatchLines(patch)
  const headers = hunkHeaders(patch)
  const keep = new Set<number>()
  lines.forEach((line, index) => {
    if (!matchesAuth(line)) return

    for (let i = index - OTHER_FILE_CONTEXT; i <= index + OTHER_FILE_CONTEXT; i++)
      if (lines[i]?.hunk === line.hunk) keep.add(i)
  })
  const inOrder = [...keep].sort((a, b) => a - b)
  const kept = inOrder.slice(0, MAX_OTHER_FILE_LINES)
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
export const otherFileContext = (files: PrFile[], findingFiles: Set<string>): Snippet[] => {
  const others = files.filter(
    (file) => isSendableFile(file.filename) && file.patch && !findingFiles.has(file.filename),
  )
  const snippets = others.flatMap(({ filename, patch = '' }): Snippet[] => {
    const context = contextOf(patch)
    // A possible secret keeps the file's context out; the rest goes on.
    if (!context || patchMayHoldSecret(context.lines, filename)) return []

    return [{ file: filename, text: context.text }]
  })
  return snippets.slice(0, MAX_OTHER_FILES)
}
