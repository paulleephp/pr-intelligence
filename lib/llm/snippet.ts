// The snippets (S7.2-T19; the user, 2026-12-24). Each marked line gets an excerpt: up to
// IN_HUNK_REACH diff lines either side inside its own hunk and the hunks just before and after it,
// since a removed check's replacement is often a decorator one hunk up, and at least `context`
// either side across hunks. A 300-line hunk is never sent whole. Excerpts of one file that overlap
// or touch are merged into one snippet, each hunk keeping its @@ header, with the marked lines'
// ids in a gutter.
import type { LineExcerpt, PatchLine, Snippet } from '@/lib/types/llm/message'
import { IN_HUNK_REACH } from './constants'
import { type FlaggedLine, findIndex, HUNK_HEADER, hunkHeaders, toPatchLines } from './patch-lines'

const hunkBounds = (lines: PatchLine[], hunk: number): [number, number] => [
  lines.findIndex((line) => line.hunk === hunk),
  lines.findLastIndex((line) => line.hunk === hunk),
]

/** The excerpt around the marked line, or null if the patch doesn't have it. */
export const excerptOf = (
  patch: string,
  finding: FlaggedLine,
  context: number,
): LineExcerpt | null => {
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
  return { lines, headers: hunkHeaders(patch), index, start, end }
}

/** The diff lines an excerpt shows, for the secret check. */
export const excerptLines = ({ lines, start, end }: LineExcerpt): PatchLine[] =>
  lines.slice(start, end + 1)

/** The same excerpt stretched over the whole patch (whole-patch.ts). */
export const wholePatchExcerpt = (excerpt: LineExcerpt): LineExcerpt => ({
  ...excerpt,
  start: 0,
  end: excerpt.lines.length - 1,
})

interface Range {
  start: number
  end: number
}

// Ranges that overlap or touch become one.
const mergeRanges = (ranges: Range[]): Range[] => {
  const inOrder = [...ranges].sort((a, b) => a.start - b.start)
  const merged: Range[] = []
  for (const range of inOrder) {
    const last = merged.at(-1)
    if (last && range.start <= last.end + 1) last.end = Math.max(last.end, range.end)
    else merged.push({ ...range })
  }
  return merged
}

/**
 * One file's marked excerpts, merged: every line starts with a gutter as wide as the longest tag,
 * holding "[id]" on a marked line and spaces elsewhere. All excerpts must share one patch.
 */
export const mergeExcerpts = (
  file: string,
  flagged: { id: string; excerpt: LineExcerpt }[],
): Snippet[] => {
  const { lines, headers } = flagged[0].excerpt
  const tags = new Map<number, string[]>()
  for (const { id, excerpt } of flagged)
    tags.set(excerpt.index, [...(tags.get(excerpt.index) ?? []), id])
  const tagOf = (index: number) => `[${tags.get(index)?.join(',')}]`
  const tagLengths = [...tags.keys()].map((index) => tagOf(index).length)
  const width = Math.max(...tagLengths) + 1
  const gutter = (index: number) => (tags.has(index) ? tagOf(index) : '').padEnd(width)
  const ranges = mergeRanges(flagged.map(({ excerpt }) => excerpt))
  return ranges.map(({ start, end }) => {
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
