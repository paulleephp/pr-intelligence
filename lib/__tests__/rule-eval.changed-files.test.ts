/**
 * lib/rule-eval/changed-files.ts: toChangedFiles (E1, #181). Cases store only the patch, so
 * additions and deletions are counted from it, skipping '@@' hunk headers.
 */
import { describe, expect, it } from 'vitest'
import { PRFileStatus } from '../diff/constants/file'
import { toChangedFiles } from '../rule-eval/changed-files'
import type { EvalCaseFile } from '../types/rule-eval/score'

const file = (patch: string, filename = 'src/a.ts'): EvalCaseFile => ({
  filename,
  status: PRFileStatus.Modified,
  patch,
})

describe('toChangedFiles', () => {
  it.each<[string, string, number, number]>([
    ['an empty patch', '', 0, 0],
    ['a hunk header only', '@@ -1,2 +1,3 @@', 0, 0],
    ['context lines only', '@@ -1,2 +1,2 @@\n a\n b', 0, 0],
    ['added and removed lines', '@@ -1,3 +1,4 @@\n a\n-b\n+c\n+d\n e', 2, 1],
    ['two hunks', '@@ -1 +1 @@\n-a\n+b\n@@ -9 +9,2 @@\n+c\n z', 2, 1],
    ['an added line that reads like a header', '@@ -1 +1 @@\n+@@ not a header', 1, 0],
  ])('counts %s', (_, patch, additions, deletions) => {
    const [changed] = toChangedFiles([file(patch)])

    expect(changed).toMatchObject({ additions, deletions })
  })

  it('keeps the filename, status and patch, one entry per file in order', () => {
    const files = [
      file('@@ -1 +1 @@\n+x', 'src/one.ts'),
      { filename: 'src/two.ts', status: PRFileStatus.Removed, patch: '@@ -1 +0,0 @@\n-y' },
    ]

    expect(toChangedFiles(files)).toEqual([
      { ...files[0], additions: 1, deletions: 0 },
      { ...files[1], additions: 0, deletions: 1 },
    ])
  })
})
