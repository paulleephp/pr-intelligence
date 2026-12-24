// Part 2's snippet (S7.2-T19; the user, 2026-12-24): the flagged line with up to `context` diff
// lines either side, across hunk boundaries. Each hunk keeps its @@ header, so Claude sees where
// unchanged lines are left out. On the motivating PR, a method's new decorator and the removed
// check in its body are in neighbouring hunks, which Part 1's one-hunk snippet never shows.
import { type FlaggedLine, findIndex, toPatchLines } from '../snippet'
import type { PatchLine } from '../types'

const HUNK_HEADER = '@@'

/** The gutter before each line: the flagged line is marked, the others are not. */
export const FLAGGED_MARK = '>'
const UNMARKED = ' '

export interface Snippet {
  /** The diff lines shown, without the headers: what the secret check reads. */
  lines: PatchLine[]
  /** The flagged diff line, as the patch has it. */
  flagged: PatchLine
  /** What Claude sees: a gutter column, then the patch line or its hunk's header. */
  text: string
}

const hunkHeaders = (patch: string): string[] =>
  patch.split('\n').filter((line) => line.startsWith(HUNK_HEADER))

/** The flagged line with `context` diff lines either side, in any hunk; null if not found. */
export const cutSnippetAcrossHunks = (
  patch: string,
  finding: FlaggedLine,
  context: number,
): Snippet | null => {
  const all = toPatchLines(patch)
  const index = findIndex(all, finding)
  if (index === -1) return null
  const headers = hunkHeaders(patch)
  const lines = all.slice(Math.max(0, index - context), index + context + 1)
  const flagged = all[index]
  const text: string[] = []
  let hunk = -1
  for (const line of lines) {
    if (line.hunk !== hunk) {
      hunk = line.hunk
      text.push(`${UNMARKED}${headers[hunk] ?? HUNK_HEADER}`)
    }
    text.push(`${line === flagged ? FLAGGED_MARK : UNMARKED}${line.text}`)
  }
  return { lines, flagged, text: text.join('\n') }
}
