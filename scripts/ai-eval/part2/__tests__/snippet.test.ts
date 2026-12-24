/**
 * scripts/ai-eval/part2/snippet.ts (S7.2-T19): Part 2's snippet reaches into neighbouring hunks,
 * keeps each hunk's @@ header, and marks the flagged line with ">" in a gutter column.
 */
import { describe, expect, it } from 'vitest'
import { cutSnippetAcrossHunks, FLAGGED_MARK } from '../snippet'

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

const textLines = (patch: string, context: number) =>
  cutSnippetAcrossHunks(patch, REMOVED, context)?.text.split('\n') ?? []

describe('cutSnippetAcrossHunks', () => {
  it('reaches into the hunk before, with both @@ headers', () => {
    expect(textLines(PATCH, 5)).toEqual([
      ' @@ -10,4 +10,5 @@ export class Resolver {',
      '  ',
      ' +  @Authorize(globalClaim(Permission.RemoveClub))',
      '    @Mutation(() => Club)',
      '    async removeClub(user) {',
      ' @@ -20,5 +21,3 @@ export class Resolver {',
      '      const id = user.id',
      '>-    if (!(await user.hasAnyPermission(["remove:club"]))) {',
      ' -      throw new UnauthorizedException()',
      '      // Do transaction',
      '      return remove(id)',
    ])
  })

  it('marks only the flagged line', () => {
    const marked = textLines(PATCH, 5).filter((line) => line.startsWith(FLAGGED_MARK))

    expect(marked).toEqual(['>-    if (!(await user.hasAnyPermission(["remove:club"]))) {'])
  })

  it('stays in one hunk, with its header, when the context fits in it', () => {
    expect(textLines(PATCH, 1)).toEqual([
      ' @@ -20,5 +21,3 @@ export class Resolver {',
      '      const id = user.id',
      '>-    if (!(await user.hasAnyPermission(["remove:club"]))) {',
      ' -      throw new UnauthorizedException()',
    ])
  })

  it('returns the diff lines without headers, for the secret check, and the flagged one', () => {
    const snippet = cutSnippetAcrossHunks(PATCH, REMOVED, 1)

    expect(snippet?.lines.map((line) => line.text)).toEqual([
      '     const id = user.id',
      '-    if (!(await user.hasAnyPermission(["remove:club"]))) {',
      '-      throw new UnauthorizedException()',
    ])
    expect(snippet?.flagged).toMatchObject({ marker: '-', oldLine: 21, hunk: 1 })
  })

  // Two identical removed lines: the old line picks the right one, where the text alone can't.
  it('finds a removed line by its old line, not the first line with the same text', () => {
    const twice = [
      '@@ -1,2 +1,0 @@',
      '-check()',
      '-a()',
      '@@ -9,2 +7,0 @@',
      '-check()',
      '-b()',
    ].join('\n')
    const snippet = cutSnippetAcrossHunks(twice, { evidence: 'check()', oldLine: 9 }, 0)

    expect(snippet?.text.split('\n')).toEqual([' @@ -9,2 +7,0 @@', '>-check()'])
  })

  it('finds an added line by its line in the new file', () => {
    const added = { evidence: '@Authorize(globalClaim(Permission.RemoveClub))', line: 12 }

    expect(cutSnippetAcrossHunks(PATCH, added, 0)?.text.split('\n')).toEqual([
      ' @@ -10,4 +10,5 @@ export class Resolver {',
      '>+  @Authorize(globalClaim(Permission.RemoveClub))',
    ])
  })

  it("returns null when the flagged line isn't in the patch", () => {
    expect(cutSnippetAcrossHunks(PATCH, { evidence: 'nope', oldLine: 99 }, 5)).toBeNull()
  })
})
