import type { ChangedFile } from '../types/pr/metadata'
import type { LineCounts } from '../types/rule-eval/changed-files'
import type { EvalCaseFile } from '../types/rule-eval/score'

const HUNK_HEADER = '@@'

// GitHub sends additions and deletions with each file; the cases store only the patch, so count them.
const countLines = (patch: string): LineCounts => {
  let additions = 0
  let deletions = 0
  for (const line of patch.split('\n')) {
    if (line.startsWith(HUNK_HEADER)) continue
    if (line.startsWith('+')) additions++
    else if (line.startsWith('-')) deletions++
  }
  return { additions, deletions }
}

export const toChangedFiles = (files: EvalCaseFile[]): ChangedFile[] =>
  files.map((file) => ({ ...file, ...countLines(file.patch) }))
