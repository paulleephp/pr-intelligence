/**
 * A JS/TS file with a given number of counted lines, for the review size tile and the largest file
 * tests.
 */
import type { ChangedFile } from '@/lib/types/pr/metadata'

export const linesFile = (filename: string, lines: number): ChangedFile => ({
  filename,
  status: 'added',
  additions: lines,
  deletions: 0,
  patch: [
    `@@ -0,0 +1,${lines} @@`,
    ...Array.from({ length: lines }, (_, i) => `+export const shelf${i} = ${i}`),
  ].join('\n'),
})
