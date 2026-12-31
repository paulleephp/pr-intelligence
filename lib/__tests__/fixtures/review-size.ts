/**
 * Builders for the review-size tests (S7-T26): the bands (review-size.bands.test.ts), the
 * counted lines (review-size.test.ts) and the largest file in blast radius
 * (blast-radius.largest-file.test.ts).
 */
import type { ChangedFile } from '@/lib/types/pr/metadata'

/** A patch adding `count` distinct, harmless lines. */
export const addedLines = (count: number): string =>
  [
    `@@ -0,0 +1,${count} @@`,
    ...Array.from({ length: count }, (_, i) => `+const value${i} = ${i}`),
  ].join('\n')

/** A modified file with `lines` added lines, each counted unless a rule leaves the file out. */
export const sized = (filename: string, lines: number): ChangedFile => ({
  filename,
  status: 'modified',
  additions: lines,
  deletions: 0,
  patch: addedLines(lines),
})

/** One hunk replacing `removed` with `added`. */
export const replaced = (removed: string[], added: string[]): string =>
  [
    `@@ -1,${removed.length} +1,${added.length} @@`,
    ...removed.map((line) => `-${line}`),
    ...added.map((line) => `+${line}`),
  ].join('\n')
