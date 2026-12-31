/**
 * "Ask Claude" and review size (S8-C19): size is its own tile, not a finding, so a large PR
 * adds no row to the preview. With nothing flagged it gets a general review (S8-C18). Code:
 * buildAskClaude in lib/llm/ask-claude.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { buildAskClaude } from '@/lib/llm/ask-claude'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { added, file, plain, promptOf } from './fixtures/ask-claude'

/** Clean JS/TS lines: 950 of them make a very large PR. */
const getBigFile = (lines: number) => file('src/big.ts', added(plain('big', lines)), lines)
const HASH = file('src/hash.ts', added(['const digest = md5(password)']))
const PULL = { title: 'Tidy up', body: null }

/** buildAskClaude as the analysis route calls it. */
const getAskClaude = (files: ChangedFile[]) =>
  buildAskClaude(PULL, files, analyzeDiff(files).aggregate.findings, false)

describe('buildAskClaude and review size', () => {
  it('gives a very large PR with no findings a general review, with no rows', () => {
    const result = getAskClaude([getBigFile(950)])

    expect(analyzeDiff([getBigFile(950)]).reviewSize.band).toBe('very-large')
    expect(result).toMatchObject({ mode: 'general-review', findings: [] })
    expect(promptOf(result)).toContain('flagged no lines in it')
    expect(promptOf(result)).toContain('const big949 = 949')
  })

  it("lists a large PR's findings as for a small one, with no row for its size", () => {
    const rowIds = (lines: number) =>
      getAskClaude([getBigFile(lines), HASH]).findings.map((row) => row.id)

    expect(rowIds(950)).toEqual(rowIds(1))
    expect(rowIds(950).join()).not.toMatch(/R04/)
  })
})
