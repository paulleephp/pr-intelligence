import { HUNK_RANGE, NEW_FILE_START, OLD_FILE_START } from '@/lib/diff/regex/patch'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { MarkedLine, PatchLine } from '@/lib/types/llm/message'

export const HUNK_HEADER = '@@'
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

// GitHub ends a hunk header with a line of code as context, often unchanged code that no rule or
// secret scan saw, such as a top-level key. Only the line numbers are sent (banh-mi, #281).
const bareHeader = (header: string): string => HUNK_RANGE.exec(header)?.[0] ?? HUNK_HEADER

/** The patch's hunk headers, line numbers only, in order. */
export const hunkHeaders = (patch: string): string[] => {
  const headers = patch.split('\n').filter((line) => line.startsWith(HUNK_HEADER))
  return headers.map(bareHeader)
}

/** The patch as it may be sent: each hunk header cut to its line numbers. */
export const withBareHeaders = (patch: string): string => {
  const lines = patch.split('\n')
  const sendable = lines.map((line) => (line.startsWith(HUNK_HEADER) ? bareHeader(line) : line))
  return sendable.join('\n')
}

/** Where a marked line is, so Claude can match it to the snippet. */
export const markedLine = ({ marker, newLine, oldLine }: PatchLine): MarkedLine =>
  marker === REMOVED
    ? { side: 'removed', number: oldLine ?? 0 }
    : { side: 'added', number: newLine }

/** What locates a flagged line: its line in the new or the old file, else its trimmed text. */
export type FlaggedLine = Pick<Pattern, 'evidence' | 'line' | 'oldLine'>

// A finding with a line points at an added line, one with an old line at a removed line (R02
// since S7.2-T15). Older R02 findings from a removed line have neither, so they're found by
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
