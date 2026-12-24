// The whole patch for a small PR (the user, 2026-12-24): when the PR's JS/TS patches add up to at
// most WHOLE_PATCH_LIMIT characters, the message carries every listed file's whole patch instead
// of snippets, the findings' files with the "[id]" gutter. A bigger PR keeps the snippets, so the
// worst case stays bounded. Any possible secret keeps the PR on snippets.
import { hasSecret } from '../eligibility'
import { toPatchLines } from '../snippet'
import type { EvalCase } from './cases'
import { isListed, type PrFile } from './other-files'
import { type CaseWindow, mergeWindows } from './snippet'
import type { Snippet } from './types'

/** A PR's patches up to this many characters go whole (the user, 2026-12-24). */
export const WHOLE_PATCH_LIMIT = 20_000

const wholeWindow = (window: CaseWindow): CaseWindow => ({
  ...window,
  start: 0,
  end: window.lines.length - 1,
})

// One whole patch per file with a sent finding, in order of the files' first finding.
const flaggedPatches = (sent: EvalCase[]): Snippet[] =>
  [...new Set(sent.map((c) => c.input.finding.file))].flatMap((file) => {
    const cases = sent.filter((c) => c.input.finding.file === file)
    return mergeWindows(
      file,
      cases.map((c) => ({ id: c.id, window: wholeWindow(c.window) })),
    )
  })

/** Every listed file's whole patch, or null when over `limit` or a secret may show. */
export const wholePatch = (
  sent: EvalCase[],
  files: PrFile[] = [],
  limit = WHOLE_PATCH_LIMIT,
): Snippet[] | null => {
  const flaggedFiles = new Set(sent.map((c) => c.input.finding.file))
  if (sent.some((c) => hasSecret(c.window.lines, c.input.finding.file))) return null
  const others = files.filter(
    (file) => isListed(file) && file.patch && !flaggedFiles.has(file.filename),
  )
  if (others.some(({ filename, patch = '' }) => hasSecret(toPatchLines(patch), filename)))
    return null
  const snippets = [
    ...flaggedPatches(sent),
    ...others.map(({ filename, patch = '' }) => ({ file: filename, text: patch })),
  ]
  const size = snippets.reduce((sum, { text }) => sum + text.length, 0)
  return size <= limit ? snippets : null
}
