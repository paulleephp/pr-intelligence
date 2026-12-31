/**
 * findRegexFinding's `onlyIf` (S7.2-T22): a line counts only when it also matches that regex.
 * Without it (R09, R10), every matching line counts, as before.
 */
import { describe, expect, it } from 'vitest'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { findRegexFinding } from '@/lib/diff/util/regex-finding'
import { RULE_IDS } from '@/lib/shared/rule-ids'

const getHunks = (lines: string[]) =>
  parsePatch(['@@ -1 +1 @@', ...lines.map((line) => `+${line}`)].join('\n'))

const find = (lines: string[], onlyIf?: RegExp) =>
  findRegexFinding(getHunks(lines), 'src/a.ts', {
    ruleId: RULE_IDS.OAUTH_STATE,
    patterns: [/\bstate=\w+/],
    buildMessage: (filename, match) => `${filename}: ${match}`,
    onlyIf,
  })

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
