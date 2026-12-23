import { NEW_FILE_START } from '@/lib/diff/regex/patch'
import type { Pattern } from '@/types/diff/pattern'
import type { PatchLine } from './types'

/** Lines of patch context either side of the flagged line (S7-T1 step 5). */
export const CONTEXT_LINES = 5

const HUNK_HEADER = '@@'
const ADDED = '+'
const REMOVED = '-'
const CONTEXT = ' '
const DIFF_MARKERS = new Set([ADDED, REMOVED, CONTEXT])

/** Patch lines with their marker, their line in the new file and the hunk they belong to. */
export const toPatchLines = (patch: string): PatchLine[] => {
  const lines: PatchLine[] = []
  let hunk = -1
  let newLine = 0
  for (const text of patch.split('\n')) {
    if (text.startsWith(HUNK_HEADER)) {
      hunk++
      newLine = Number(NEW_FILE_START.exec(text)?.[1] ?? 0)
      continue
    }
    const marker = text.charAt(0)
    if (hunk < 0 || !DIFF_MARKERS.has(marker)) continue
    lines.push({ text, marker, newLine, hunk })
    if (marker !== REMOVED) newLine++
  }
  return lines
}

// A finding with a line points at an added line. R002 from a removed line has none, so it's
// found by its evidence (the trimmed line), first among removed lines, then among added ones.
const findIndex = (lines: PatchLine[], { line, evidence }: Pattern): number => {
  if (line) {
    return lines.findIndex((patchLine) => patchLine.marker === ADDED && patchLine.newLine === line)
  }
  const matches = (marker: string) => (patchLine: PatchLine) =>
    patchLine.marker === marker && patchLine.text.slice(1).trim() === evidence
  const removed = lines.findIndex(matches(REMOVED))
  return removed === -1 ? lines.findIndex(matches(ADDED)) : removed
}

/** The flagged line with up to `context` patch lines either side, never outside its hunk; null if not found. */
export const cutSnippet = (
  lines: PatchLine[],
  finding: Pattern,
  context: number = CONTEXT_LINES,
): PatchLine[] | null => {
  const index = findIndex(lines, finding)
  if (index === -1) return null
  const { hunk } = lines[index]
  return lines
    .slice(Math.max(0, index - context), index + context + 1)
    .filter((line) => line.hunk === hunk)
}
