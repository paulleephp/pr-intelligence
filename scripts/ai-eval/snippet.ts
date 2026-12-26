import { NEW_FILE_START, OLD_FILE_START } from '@/lib/diff/regex/patch'
import type { Pattern } from '@/types/diff/pattern'
import type { PatchLine } from './types'

/** Lines of patch context either side of the flagged line (S7-T1 step 5). */
export const CONTEXT_LINES = 5

const HUNK_HEADER = '@@'
const ADDED = '+'
const REMOVED = '-'
const CONTEXT = ' '
const DIFF_MARKERS = new Set([ADDED, REMOVED, CONTEXT])

/** Patch lines with their marker, their lines in the new and old file, and their hunk. */
export const toPatchLines = (patch: string): PatchLine[] => {
  const lines: PatchLine[] = []
  let hunk = -1
  let newLine = 0
  let oldLine = 0
  for (const text of patch.split('\n')) {
    if (text.startsWith(HUNK_HEADER)) {
      hunk++
      newLine = Number(NEW_FILE_START.exec(text)?.[1] ?? 0)
      oldLine = Number(OLD_FILE_START.exec(text)?.[1] ?? 0)
      continue
    }
    const marker = text.charAt(0)
    if (hunk < 0 || !DIFF_MARKERS.has(marker)) continue
    lines.push({ text, marker, newLine, hunk, ...(marker !== ADDED && { oldLine }) })
    if (marker !== REMOVED) newLine++
    if (marker !== ADDED) oldLine++
  }
  return lines
}

/** What locates a flagged line: its line in the new or the old file, else its trimmed text. */
export type FlaggedLine = Pick<Pattern, 'evidence' | 'line' | 'oldLine'>

// A finding with a line points at an added line, one with an old line at a removed line (R002
// since S7.2-T15). Older R002 findings from a removed line have neither, so they're found by
// their evidence (the trimmed line), first among removed lines, then among added ones.
export const findIndex = (lines: PatchLine[], { line, oldLine, evidence }: FlaggedLine): number => {
  if (line) {
    return lines.findIndex((patchLine) => patchLine.marker === ADDED && patchLine.newLine === line)
  }
  if (oldLine) {
    return lines.findIndex(
      (patchLine) => patchLine.marker === REMOVED && patchLine.oldLine === oldLine,
    )
  }
  const matches = (marker: string) => (patchLine: PatchLine) =>
    patchLine.marker === marker && patchLine.text.slice(1).trim() === evidence
  const removed = lines.findIndex(matches(REMOVED))
  return removed === -1 ? lines.findIndex(matches(ADDED)) : removed
}

/** The flagged line with up to `context` patch lines either side, never outside its hunk; null if not found. */
export const cutSnippet = (
  lines: PatchLine[],
  finding: FlaggedLine,
  context: number = CONTEXT_LINES,
): PatchLine[] | null => {
  const index = findIndex(lines, finding)
  if (index === -1) return null
  const { hunk } = lines[index]
  return lines
    .slice(Math.max(0, index - context), index + context + 1)
    .filter((line) => line.hunk === hunk)
}
