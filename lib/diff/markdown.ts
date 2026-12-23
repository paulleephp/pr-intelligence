import type { MarkdownSummary, SpecToolMarkdown } from '@/lib/types/diff/markdown'
import { SPEC_FOLDERS } from './constants/spec-folders'
import { MARKDOWN_FILE_PATTERN } from './regex/markdown'

const PATH_SEPARATOR = '/'

/** Where `folder` starts in the path: at its start or after a `/`; -1 if it isn't there. */
const folderIndex = (path: string, folder: string): number => {
  if (path.startsWith(folder)) return 0
  const index = path.indexOf(`${PATH_SEPARATOR}${folder}`)
  return index === -1 ? -1 : index + 1
}

/** The change or spec folder a file is in (its path up to that folder), or null. */
const unitOf = (path: string, units: readonly string[]): string | null => {
  for (const unitsFolder of units) {
    const start = folderIndex(path, unitsFolder)
    if (start === -1) continue
    const rest = path.slice(start + unitsFolder.length)
    const end = rest.indexOf(PATH_SEPARATOR)
    // A file directly in the units folder belongs to no change or spec.
    return end === -1 ? null : path.slice(0, start + unitsFolder.length + end)
  }
  return null
}

const toSpecTools = (paths: string[]): SpecToolMarkdown[] =>
  SPEC_FOLDERS.flatMap(({ tool, folder, units }) => {
    const inFolder = paths.filter((path) => folderIndex(path, folder) !== -1)
    if (inFolder.length === 0) return []
    const unitFolders = new Set(inFolder.map((path) => unitOf(path, units)).filter(Boolean))
    return [unitFolders.size > 0 ? { tool, folders: unitFolders.size } : { tool }]
  })

/**
 * Takes the Markdown files out of a PR's changed files (S7.2-T9): they aren't reviewed or counted
 * anywhere. Returns the rest, and a summary of the Markdown when there is any. No content is read.
 */
export const splitMarkdown = <T extends { filename: string }>(
  changedFiles: T[],
): { files: T[]; markdown?: MarkdownSummary } => {
  const files: T[] = []
  const markdownPaths: string[] = []
  for (const file of changedFiles) {
    if (MARKDOWN_FILE_PATTERN.test(file.filename)) markdownPaths.push(file.filename.toLowerCase())
    else files.push(file)
  }
  if (markdownPaths.length === 0) return { files }
  const specTools = toSpecTools(markdownPaths)
  return {
    files,
    markdown: {
      files: markdownPaths.length,
      ...(specTools.length > 0 && { specTools }),
    },
  }
}
