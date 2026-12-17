/**
 * Unscanned reasons for files shaped as GitHub sends them (S7-T34: moved from the e2e specs,
 * fixture #3). GitHub sends no patch for a binary file or a pure rename, so both are 'no-patch';
 * a text file that isn't JS or TS is 'not-js-ts'. The sentence built from these:
 * unscanned-reasons.test.ts and RiskIndicator.test.tsx.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import type { ChangedFile } from '@/lib/types/pr/metadata'

const FIXTURE_3: ChangedFile[] = [
  { filename: 'assets/logo.png', status: 'modified', additions: 0, deletions: 0, patch: '' },
  {
    filename: 'docs/notes.txt',
    status: 'modified',
    additions: 1,
    deletions: 0,
    patch: '@@ -1 +1,2 @@\n Notes for the fixture shop.\n+Shelves are sorted by aisle.',
  },
  {
    filename: 'src/api/products-client.ts',
    status: 'renamed',
    additions: 0,
    deletions: 0,
    patch: '',
  },
]

describe('unscanned files as GitHub sends them', () => {
  it("gives a binary image and a pure rename 'no-patch', and a text file 'not-js-ts'", () => {
    const { unscannedFiles, aggregate } = analyzeDiff(FIXTURE_3)

    expect(unscannedFiles).toEqual(
      expect.arrayContaining([
        { filename: 'assets/logo.png', reason: 'no-patch' },
        { filename: 'docs/notes.txt', reason: 'not-js-ts' },
        { filename: 'src/api/products-client.ts', reason: 'no-patch' },
      ]),
    )
    expect(unscannedFiles).toHaveLength(3)
    expect(aggregate.totalFindings).toBe(0)
  })

  it('lists none of them as files to look at', () => {
    expect(analyzeDiff(FIXTURE_3).filesToReview).toEqual([])
  })
})
