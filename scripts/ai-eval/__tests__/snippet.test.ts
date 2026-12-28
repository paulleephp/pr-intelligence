/**
 * scripts/ai-eval/snippet.ts cutSnippet: the flagged line with `context` patch lines either side
 * (±5 by default; Part 2 also runs ±15), never outside its hunk.
 */
import { describe, expect, it } from 'vitest'
import { toPatchLines } from '@/lib/llm/patch-lines'
import type { Pattern } from '@/lib/types/diff/pattern'
import { CONTEXT_LINES, cutSnippet } from '../snippet'

const FINDING: Pattern = { ruleId: 'R007', severity: 'high', filename: 'a.ts', message: 'm' }

/** One hunk of `count` added lines, `line <i>`, starting at line 1. */
const hunk = (count: number, start = 1) =>
  [
    `@@ -0,0 +${start},${count} @@`,
    ...Array.from({ length: count }, (_, i) => `+line ${start + i}`),
  ].join('\n')

const cut = (patch: string, line: number, context?: number) =>
  cutSnippet(toPatchLines(patch), { ...FINDING, line }, context)?.map((l) => l.text)

const range = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => `+line ${first + i}`)

describe('cutSnippet', () => {
  it('takes ±5 lines by default', () => {
    expect(CONTEXT_LINES).toBe(5)
    expect(cut(hunk(40), 20)).toEqual(range(15, 25))
  })

  it.each([
    [0, range(20, 20)],
    [5, range(15, 25)],
    [15, range(5, 35)],
  ])('takes ±%i lines when asked', (context, expected) => {
    expect(cut(hunk(40), 20, context)).toEqual(expected)
  })

  it('stops at the start and end of the patch', () => {
    expect(cut(hunk(10), 2, 15)).toEqual(range(1, 10))
  })

  it('never reaches into another hunk, at any width', () => {
    const patch = `${hunk(5)}\n${hunk(5, 100)}`

    expect(cut(patch, 101, 15)).toEqual(range(100, 104))
    expect(cut(patch, 3, 15)).toEqual(range(1, 5))
  })

  it("gives null when the flagged line isn't in the patch", () => {
    expect(cutSnippet(toPatchLines(hunk(5)), { ...FINDING, line: 99 })).toBeNull()
  })

  // R002 from a removed line has no line number; it's found by its evidence.
  it('finds a finding without a line by its evidence, first among removed lines', () => {
    const patch = ['@@ -1,3 +1,3 @@', ' keep', '-  const old = 1', '+  const old = 1', ' end'].join(
      '\n',
    )
    const lines = cutSnippet(toPatchLines(patch), { ...FINDING, evidence: 'const old = 1' }, 0)

    expect(lines?.map((l) => l.text)).toEqual(['-  const old = 1'])
  })
})
