/**
 * parsePatch: removedLineNumbers, the line number of each removed line in the old version of the
 * file (S7.2-T15). R002's removed checks take their `oldLine` from it. Context lines advance both
 * counters, `-` only the old one, `+` only the new one, and each hunk header resets both.
 */
import { describe, expect, it } from 'vitest'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { patchLines } from './fixtures/diff'

const numbers = (...lines: string[]) => parsePatch(patchLines(...lines)).removedLineNumbers

describe('parsePatch: removedLineNumbers', () => {
  it("numbers removed lines from the hunk's old-file start", () => {
    expect(numbers('@@ -10,4 +10,2 @@', ' a', '-b', '-c', ' d')).toEqual([11, 12])
  })

  it('counts context lines but not added lines', () => {
    expect(numbers('@@ -1,5 +1,4 @@', ' a', '+b', '+c', '-d', ' e', '-f', '+g')).toEqual([2, 4])
  })

  it("starts again from each hunk's header", () => {
    const twoHunks = ['@@ -1,3 +1,3 @@', ' a', '-b', '+c', ' d'].concat([
      '@@ -40,4 +50,3 @@',
      ' e',
      '+f',
      '-g',
      '-h',
      ' i',
    ])

    expect(numbers(...twoHunks)).toEqual([2, 41, 42])
  })

  it('numbers a deleted file from 1', () => {
    expect(numbers('@@ -1,3 +0,0 @@', '-a', '-b', '-c')).toEqual([1, 2, 3])
  })

  it('reads a hunk header without line counts, or with a section heading', () => {
    expect(numbers('@@ -7 +7 @@', '-a', '+b')).toEqual([7])
    expect(numbers('@@ -20,3 +20,2 @@ function load() {', ' a', '-b')).toEqual([21])
  })

  it("doesn't count file headers or the no-newline marker", () => {
    const patch = ['--- a/x.ts', '+++ b/x.ts', '@@ -1,3 +1,2 @@', ' a', '-b'].concat([
      '\\ No newline at end of file',
      '+c',
      '-d',
    ])

    expect(numbers(...patch)).toEqual([2, 3])
  })

  it('gives one number per removed line, in the same order, beside the added numbers', () => {
    const { removed, removedLineNumbers, addedLineNumbers } = parsePatch(
      patchLines('@@ -5,4 +5,4 @@', ' a', '-b', '+c', ' d', '-e', '+f'),
    )

    expect(removed).toEqual(['b', 'e'])
    expect(removedLineNumbers).toEqual([6, 8])
    expect(addedLineNumbers).toEqual([6, 8])
  })

  it('is empty for an empty patch', () => {
    expect(parsePatch('').removedLineNumbers).toEqual([])
  })
})
