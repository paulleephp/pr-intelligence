/**
 * lib/llm/snippet.ts (S7.2-T19): a flagged line's excerpt reaches up to 40 lines
 * inside its own hunk and the hunks just before and after it, and ±N across hunks; excerpts of one file merge into one snippet, with each
 * hunk's @@ header (line numbers only: GitHub's source-line context isn't sent) and the flagged
 * lines' ids in a gutter.
 */
import { describe, expect, it } from 'vitest'
import { IN_HUNK_REACH } from '@/lib/llm/constants'
import type { FlaggedLine } from '@/lib/llm/patch-lines'
import { excerptLines, excerptOf, mergeExcerpts } from '@/lib/llm/snippet'

// The motivating PR's shape: a decorator added in one hunk, the check removed in the next.
const PATCH = [
  '@@ -10,4 +10,5 @@ export class Resolver {',
  '   }',
  ' ',
  '+  @Authorize(globalClaim(Permission.RemoveClub))',
  '   @Mutation(() => Club)',
  '   async removeClub(user) {',
  '@@ -20,5 +21,3 @@ export class Resolver {',
  '     const id = user.id',
  '-    if (!(await user.hasAnyPermission(["remove:club"]))) {',
  '-      throw new UnauthorizedException()',
  '     // Do transaction',
  '     return remove(id)',
].join('\n')

const REMOVED = { evidence: 'if (!(await user.hasAnyPermission(["remove:club"]))) {', oldLine: 21 }

const text = (patch: string, context: number, finding: FlaggedLine = REMOVED, id = '7') => {
  const excerpt = excerptOf(patch, finding, context)
  return excerpt ? mergeExcerpts('a.ts', [{ id, excerpt }]).map((s) => s.text.split('\n')) : null
}

// An excerpt that must exist, for the tests that build several.
const excerptAt = (patch: string, n: number, context: number) => {
  const excerpt = excerptOf(patch, { evidence: `line ${n}`, oldLine: n }, context)
  if (!excerpt) throw new Error(`line ${n} isn't in the patch`)
  return { id: String(n), excerpt }
}

/** One hunk of `size` context lines, `line <i>`, with line `flagged` removed. */
const bigHunk = (size: number, flagged: number) =>
  [
    `@@ -1,${size} +1,${size - 1} @@`,
    ...Array.from({ length: size }, (_, i) => `${i + 1 === flagged ? '-' : ' '}line ${i + 1}`),
  ].join('\n')

describe('excerptOf and mergeExcerpts', () => {
  it('takes in the whole hunk before, with both @@ headers and the id in the gutter', () => {
    expect(text(PATCH, 5)).toEqual([
      [
        '    @@ -10,4 +10,5 @@',
        '       }',
        '     ',
        '    +  @Authorize(globalClaim(Permission.RemoveClub))',
        '       @Mutation(() => Club)',
        '       async removeClub(user) {',
        '    @@ -20,5 +21,3 @@',
        '         const id = user.id',
        '[7] -    if (!(await user.hasAnyPermission(["remove:club"]))) {',
        '    -      throw new UnauthorizedException()',
        '         // Do transaction',
        '         return remove(id)',
      ],
    ])
  })

  // Case #31: at ±5 the decorator one hunk up was 2 lines out of reach.
  it('takes in the hunk before even at ±1', () => {
    expect(text(PATCH, 1)?.[0]).toEqual([
      '    @@ -10,4 +10,5 @@',
      '       }',
      '     ',
      '    +  @Authorize(globalClaim(Permission.RemoveClub))',
      '       @Mutation(() => Club)',
      '       async removeClub(user) {',
      '    @@ -20,5 +21,3 @@',
      '         const id = user.id',
      '[7] -    if (!(await user.hasAnyPermission(["remove:club"]))) {',
      '    -      throw new UnauthorizedException()',
      '         // Do transaction',
      '         return remove(id)',
    ])
  })

  // Case #1: the new decorator is 23 lines above the check, in the same hunk.
  it(`shows its whole hunk up to ${IN_HUNK_REACH} lines either side, past ±N`, () => {
    const excerpt = excerptOf(bigHunk(30, 25), { evidence: 'line 25', oldLine: 25 }, 5)

    expect(excerpt && excerptLines(excerpt).map((l) => l.text)[0]).toBe(' line 1')
    expect(excerpt?.end).toBe(29)
  })

  it(`stops ${IN_HUNK_REACH} lines either side in a bigger hunk`, () => {
    const excerpt = excerptOf(bigHunk(300, 150), { evidence: 'line 150', oldLine: 150 }, 15)
    const lines = excerpt ? excerptLines(excerpt) : []

    expect(lines).toHaveLength(2 * IN_HUNK_REACH + 1)
    expect(lines[0].text).toBe(` line ${150 - IN_HUNK_REACH}`)
  })

  it('merges overlapping excerpts into one snippet, tagging each flagged line', () => {
    const patch = bigHunk(30, 10).replace(' line 14', '-line 14')
    const snippets = mergeExcerpts('a.ts', [excerptAt(patch, 10, 2), excerptAt(patch, 14, 2)])

    expect(snippets).toHaveLength(1)
    expect(snippets[0].text.split('\n').filter((line) => line.startsWith('['))).toEqual([
      '[10] -line 10',
      '[14] -line 14',
    ])
  })

  it("keeps excerpts that don't touch as separate snippets of the file", () => {
    const patch = bigHunk(200, 10).replace(' line 150', '-line 150')
    const excerpts = [excerptAt(patch, 10, 2), excerptAt(patch, 150, 2)]

    expect(mergeExcerpts('a.ts', excerpts).map((s) => s.file)).toEqual(['a.ts', 'a.ts'])
  })

  it('stops at the hunks just before and after, at ±0', () => {
    const hunks = [1, 9, 17, 25].flatMap((at) => [`@@ -${at},1 +${at},0 @@`, `-line ${at}`])

    expect(text(hunks.join('\n'), 0, { evidence: 'line 25', oldLine: 25 })?.[0]).toEqual([
      '    @@ -17,1 +17,0 @@',
      '    -line 17',
      '    @@ -25,1 +25,0 @@',
      '[7] -line 25',
    ])
  })

  it('finds a removed line by its old line, not the first line with the same text', () => {
    const twice = [
      '@@ -1,2 +1,0 @@',
      '-check()',
      '-a()',
      '@@ -9,2 +7,0 @@',
      '-check()',
      '-b()',
    ].join('\n')

    expect(text(twice, 0, { evidence: 'check()', oldLine: 9 })?.[0]).toEqual([
      '    @@ -1,2 +1,0 @@',
      '    -check()',
      '    -a()',
      '    @@ -9,2 +7,0 @@',
      '[7] -check()',
      '    -b()',
    ])
  })

  it('finds an added line by its line in the new file', () => {
    const added = { evidence: '@Authorize(globalClaim(Permission.RemoveClub))', line: 12 }

    expect(text(PATCH, 0, added)?.[0]).toContain(
      '[7] +  @Authorize(globalClaim(Permission.RemoveClub))',
    )
  })

  it("returns null when the flagged line isn't in the patch", () => {
    expect(excerptOf(PATCH, { evidence: 'nope', oldLine: 99 }, 5)).toBeNull()
  })
})
