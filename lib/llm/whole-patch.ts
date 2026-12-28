// The whole patch for a small PR (the user, 2026-12-24): when the PR's JS/TS patches add up to at
// most WHOLE_PATCH_LIMIT characters, the message carries every listed file's whole patch instead
// of snippets, the findings' files with the "[id]" gutter. A bigger PR keeps the snippets, so the
// worst case stays bounded. Any possible secret keeps the PR on snippets.
import type { MarkedFinding, PrFile, Snippet } from '@/lib/types/llm/message'
import { WHOLE_PATCH_LIMIT } from './constants'
import { toPatchLines, withBareHeaders } from './patch-lines'
import { isSendableFile } from './paths'
import { patchMayHoldSecret } from './secret-scan'
import { mergeExcerpts, wholePatchExcerpt } from './snippet'

// One whole patch per file with a sent finding, in order of the files' first finding.
const flaggedPatches = (sent: MarkedFinding[]): Snippet[] => {
  const files = [...new Set(sent.map((m) => m.item.file))]
  return files.flatMap((file) => {
    const inFile = sent.filter((m) => m.item.file === file)
    const excerpts = inFile.map((m) => ({ id: m.item.id, excerpt: wholePatchExcerpt(m.excerpt) }))
    return mergeExcerpts(file, excerpts)
  })
}

/** Every listed file's whole patch, or null when over `limit` or a secret may show. */
export const wholePatch = (
  sent: MarkedFinding[],
  files: PrFile[] = [],
  limit = WHOLE_PATCH_LIMIT,
): Snippet[] | null => {
  const flaggedFiles = new Set(sent.map((m) => m.item.file))
  if (sent.some((m) => patchMayHoldSecret(m.excerpt.lines, m.item.file))) return null
  const others = files.filter(
    (file) => isSendableFile(file.filename) && file.patch && !flaggedFiles.has(file.filename),
  )
  if (others.some(({ filename, patch = '' }) => patchMayHoldSecret(toPatchLines(patch), filename)))
    return null
  const snippets = [
    ...flaggedPatches(sent),
    ...others.map(({ filename, patch = '' }) => ({ file: filename, text: withBareHeaders(patch) })),
  ]
  const size = snippets.reduce((sum, { text }) => sum + text.length, 0)
  return size <= limit ? snippets : null
}
