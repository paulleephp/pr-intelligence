/**
 * findRegexFinding's `onlyIf` (S7.2-T22): a line counts only when it also matches that regex.
 * Without it (R015, R016), every matching line counts, as before.
 */
import { describe, expect, it } from 'vitest'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { findRegexFinding } from '@/lib/diff/util/regex-finding'

const hunks = (...lines: string[]) =>
  parsePatch(['@@ -1 +1 @@', ...lines.map((line) => `+${line}`)].join('\n'))
const find = (lines: string[], onlyIf?: RegExp) =>
  findRegexFinding(
    hunks(...lines),
    'src/a.ts',
    [/\bstate=\w+/],
    'R019',
    (f, m) => `${f}: ${m}`,
    onlyIf,
  )

describe('findRegexFinding onlyIf', () => {
  it('without onlyIf, takes the first matching line', () => {
    expect(find(['x?state=a', 'y?client_id=1&state=b'])?.line).toBe(1)
  })

  it('with onlyIf, skips matching lines that lack it', () => {
    expect(find(['x?state=a', 'y?client_id=1&state=b'], /client_id=/)).toMatchObject({
      line: 2,
      message: 'src/a.ts: state=b',
    })
  })

  it('with onlyIf, is null when no line has both', () => {
    expect(find(['x?state=a', 'y?client_id=1'], /client_id=/)).toBeNull()
  })
})
