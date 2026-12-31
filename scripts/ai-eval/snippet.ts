// Part 1's snippet (S7-T1 step 5, before S7.2-T19): the flagged line with a few patch lines
// either side, inside its own hunk. Part 2 and "Ask Claude" use lib/llm/snippet.ts.
import { type FlaggedLine, findIndex } from '@/lib/llm/patch-lines'
import type { PatchLine } from '@/lib/types/llm/message'

/** Lines of patch context either side of the flagged line (S7-T1 step 5). */
export const CONTEXT_LINES = 5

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
