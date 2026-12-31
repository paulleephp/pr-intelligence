// Which text may hold a secret (S7-T1): every line about to be sent goes through the secret
// detectors, comment lines included, since they're sent too. The detectors read only a line's
// first SECRET_SCAN_LINE_LIMIT characters, so a longer line can't be cleared and is held back
// too (banh-mi, #281). Lines here are code, without the diff marker.
import { SECRET_SCAN_LINE_LIMIT } from '@/lib/diff/constants/secret/line-filters'
import { hasAnySecret } from '@/lib/diff/secret'
import type { PatchLine } from '@/lib/types/llm/message'

/** Whether a line is too long for the detectors to read whole. */
export const hasLongLine = (lines: string[]): boolean =>
  lines.some((line) => line.length > SECRET_SCAN_LINE_LIMIT)

/** Whether a detector matches any line, comments included. */
export const detectorsMatch = (lines: string[], filename: string): boolean =>
  hasAnySecret({ added: lines, removed: [], context: [] }, filename)

/** Whether the lines can't be sent: a detector matches, or a line is too long to check. */
export const mayHoldSecret = (lines: string[], filename: string): boolean =>
  hasLongLine(lines) || detectorsMatch(lines, filename)

/** Patch lines as code, the `+`/`-`/space marker cut off; removed and context lines included. */
export const codeOf = (lines: PatchLine[]): string[] => lines.map(({ text }) => text.slice(1))

/** Patch lines, through mayHoldSecret. */
export const patchMayHoldSecret = (lines: PatchLine[], filename: string): boolean =>
  mayHoldSecret(codeOf(lines), filename)

/** The PR's title or description, line by line, through mayHoldSecret. */
export const textMayHoldSecret = (text: string, filename: string): boolean =>
  mayHoldSecret(text.split('\n'), filename)
