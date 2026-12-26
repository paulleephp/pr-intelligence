// Part 2's snippets (S7.2-T19; the user, 2026-12-24). Each flagged line gets a window: up to
// IN_HUNK_REACH diff lines either side inside its own hunk and the hunks just before and after it,
// since a removed check's replacement is often a decorator one hunk up, and at least `context`
// either side across hunks. A 300-line hunk is never sent whole. Windows of one file that overlap or touch are
// merged into one snippet, each hunk keeping its @@ header, with the flagged lines' ids in a gutter.
import { type FlaggedLine, findIndex, toPatchLines } from '../snippet'
import type { PatchLine } from '../types'
import type { Snippet } from './types'

/** How far a window reaches inside the flagged line's hunk and its neighbours (the user, 2026-12-24). */
export const IN_HUNK_REACH = 40

const HUNK_HEADER = '@@'

/** One flagged line's share of its file's patch: lines[start..end], with the flagged one at index. */
export interface CaseWindow {
  lines: PatchLine[]
  headers: string[]
  index: number
  start: number
  end: number
}

const hunkBounds = (lines: PatchLine[], hunk: number): [number, number] => [
  lines.findIndex((line) => line.hunk === hunk),
  lines.findLastIndex((line) => line.hunk === hunk),
]

/** The window around the flagged line, or null if the patch doesn't have it. */
export const windowOf = (
  patch: string,
  finding: FlaggedLine,
  context: number,
): CaseWindow | null => {
  const lines = toPatchLines(patch)
  const index = findIndex(lines, finding)
  if (index === -1) return null
  const { hunk } = lines[index]
  const [ownFirst, ownLast] = hunkBounds(lines, hunk)
  const [previousFirst] = hunkBounds(lines, hunk - 1)
  const [, nextLast] = hunkBounds(lines, hunk + 1)
  const first = previousFirst === -1 ? ownFirst : previousFirst
  const last = nextLast === -1 ? ownLast : nextLast
  const start = Math.max(0, Math.min(Math.max(first, index - IN_HUNK_REACH), index - context))
  const end = Math.min(
    lines.length - 1,
    Math.max(Math.min(last, index + IN_HUNK_REACH), index + context),
  )
  const headers = patch.split('\n').filter((line) => line.startsWith(HUNK_HEADER))
  return { lines, headers, index, start, end }
}

/** The diff lines a window shows, for the secret check. */
export const windowLines = ({ lines, start, end }: CaseWindow): PatchLine[] =>
  lines.slice(start, end + 1)

interface Range {
  start: number
  end: number
}

// Ranges that overlap or touch become one.
const mergeRanges = (ranges: Range[]): Range[] =>
  [...ranges]
    .sort((a, b) => a.start - b.start)
    .reduce<Range[]>((merged, range) => {
      const last = merged.at(-1)
      if (last && range.start <= last.end + 1) last.end = Math.max(last.end, range.end)
      else merged.push({ ...range })
      return merged
    }, [])

/**
 * One file's flagged windows, merged: every line starts with a gutter as wide as the longest tag,
 * holding "[id]" on a flagged line and spaces elsewhere. All windows must share one patch.
 */
export const mergeWindows = (
  file: string,
  flagged: { id: string; window: CaseWindow }[],
): Snippet[] => {
  const { lines, headers } = flagged[0].window
  const tags = new Map<number, string[]>()
  for (const { id, window } of flagged)
    tags.set(window.index, [...(tags.get(window.index) ?? []), id])
  const tagOf = (index: number) => `[${tags.get(index)?.join(',')}]`
  const width = Math.max(...[...tags.keys()].map((index) => tagOf(index).length)) + 1
  const gutter = (index: number) => (tags.has(index) ? tagOf(index) : '').padEnd(width)
  return mergeRanges(flagged.map(({ window }) => window)).map(({ start, end }) => {
    const text: string[] = []
    let hunk = -1
    for (let index = start; index <= end; index++) {
      if (lines[index].hunk !== hunk) {
        hunk = lines[index].hunk
        text.push(`${' '.repeat(width)}${headers[hunk] ?? HUNK_HEADER}`)
      }
      text.push(`${gutter(index)}${lines[index].text}`)
    }
    return { file, text: text.join('\n') }
  })
}
