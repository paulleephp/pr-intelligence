import type { DiffHunks } from '@/types/diff/hunk'
import { FILE_HEADER, NEW_FILE_START, OLD_FILE_START } from '../regex/patch'

const HUNK_HEADER = '@@'
const NO_NEWLINE_MARKER = '\\'

export const parsePatch = (patch: string): DiffHunks => {
  const added: string[] = []
  const removed: string[] = []
  const context: string[] = []
  const addedLineNumbers: number[] = []
  const removedLineNumbers: number[] = []
  let newLine = 0
  let oldLine = 0

  for (const line of patch.split('\n')) {
    if (line.startsWith(HUNK_HEADER)) {
      newLine = Number(NEW_FILE_START.exec(line)?.[1] ?? 0)
      oldLine = Number(OLD_FILE_START.exec(line)?.[1] ?? 0)
      continue
    }
    if (FILE_HEADER.test(line)) {
      continue
    }
    if (line.startsWith(NO_NEWLINE_MARKER)) {
      continue
    }

    const marker = line.charAt(0)
    const content = line.slice(1)

    if (marker === '+') {
      added.push(content)
      addedLineNumbers.push(newLine)
      newLine++
    } else if (marker === '-') {
      removed.push(content)
      removedLineNumbers.push(oldLine)
      oldLine++
    } else if (marker === ' ') {
      context.push(content)
      newLine++
      oldLine++
    }
  }

  return { added, removed, context, addedLineNumbers, removedLineNumbers }
}
