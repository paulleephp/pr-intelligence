/**
 * parsePatch: contextLineNumbers, the line number of each unchanged line in the new version of the
 * file (S8-C2). R024 reads added and unchanged lines together in the new file's order with it.
 * Context lines advance both counters, `-` only the old one, `+` only the new one.
 */
import { describe, expect, it } from 'vitest'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { patchLines } from './fixtures/diff'

const numbers = (...lines: string[]) => parsePatch(patchLines(...lines)).contextLineNumbers

describe('parsePatch: contextLineNumbers', () => {
  it("numbers unchanged lines from the hunk's new-file start", () => {
    expect(numbers('@@ -10,3 +10,3 @@', ' a', ' b', ' c')).toEqual([10, 11, 12])
  })

  it('counts added lines but not removed lines', () => {
    expect(numbers('@@ -1,5 +1,5 @@', ' a', '+b', '+c', ' d', '-e', '-f', ' g')).toEqual([1, 4, 5])
  })

  it("starts again from each hunk's header", () => {
    const twoHunks = ['@@ -1,2 +1,3 @@', ' a', '+b', ' c'].concat(['@@ -40,2 +60,2 @@', ' d', ' e'])

    expect(numbers(...twoHunks)).toEqual([1, 3, 60, 61])
  })

  it("doesn't count file headers or the no-newline marker", () => {
    const patch = ['--- a/x.ts', '+++ b/x.ts', '@@ -1,2 +1,2 @@', ' a'].concat([
      '\\ No newline at end of file',
      ' b',
    ])

    expect(numbers(...patch)).toEqual([1, 2])
  })

  it('gives one number per unchanged line, in the same order, beside the added numbers', () => {
    const { context, contextLineNumbers, addedLineNumbers } = parsePatch(
      patchLines('@@ -5,4 +5,4 @@', ' a', '-b', '+c', ' d', '-e', '+f'),
    )

    expect(context).toEqual(['a', 'd'])
    expect(contextLineNumbers).toEqual([5, 7])
    expect(addedLineNumbers).toEqual([6, 8])
  })

  it('is empty for an empty patch', () => {
    expect(parsePatch('').contextLineNumbers).toEqual([])
  })
})
