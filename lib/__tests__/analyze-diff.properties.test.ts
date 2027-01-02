/**
 * Property-based tests of analyzeDiff on generated changed files (fixtures/arbitraries.ts). The
 * seed is fixed, so every run checks the same inputs. A crash prints the smallest input fast-check
 * could shrink it to, a slow file the input as generated; either becomes a regression case in the
 * rule's own test file.
 * The per-regex backtracking guard on hand-made attack strings: regex.backtracking.test.ts.
 */
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { changedFile, changedFiles } from './fixtures/arbitraries'

const SEED = 20_270_103

/**
 * One file's analysis takes under 10 ms here, even with a 10,000-character line. A regex that
 * backtracks badly takes seconds, so this limit leaves room for a slow CI machine.
 */
const LIMIT_MS = 500

const getElapsedMs = (run: () => unknown): number => {
  const start = performance.now()
  run()

  return performance.now() - start
}

describe('analyzeDiff properties', () => {
  it('never throws, whatever the patches and file names', async () => {
    await fc.assert(
      fc.property(changedFiles, (files) => {
        analyzeDiff(files)
      }),
      { seed: SEED, numRuns: 200 },
    )
  })

  it('analyzes each file in time, long lines of rule pieces included', async () => {
    await fc.assert(
      fc.property(changedFile, (file) => {
        const elapsed = getElapsedMs(() => analyzeDiff([file]))

        expect(elapsed, 'a regex may backtrack on this file (possible ReDoS)').toBeLessThan(
          LIMIT_MS,
        )
      }),
      // No shrinking: each step would rerun the slow input, holding CI for minutes.
      { seed: SEED, numRuns: 200, endOnFailure: true },
    )
  })
})
