/**
 * The largest file in blast radius (S7-T26): the JS/TS file with the most counted lines (the
 * review size count), named. Up to 100 Contained, 101–400 Moderate, over 400 Wide (user,
 * 2026-12-12); the overall level is the highest of the measures. What counts: review-size.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { getBlastRadius } from '@/lib/diff/blast-radius'
import { analyzeDiff } from '@/lib/diff/core'
import { sized } from './fixtures/review-size'

describe('largest file', () => {
  it.each([
    [1, 'contained'],
    [100, 'contained'],
    [101, 'moderate'],
    [400, 'moderate'],
    [401, 'wide'],
  ] as const)('with %i counted lines, is %s', (lines, level) => {
    expect(getBlastRadius([sized('src/big.ts', lines)]).largestFile).toEqual({
      filename: 'src/big.ts',
      lines,
      level,
    })
  })

  it.each([
    [101, 'moderate'],
    [401, 'wide'],
  ] as const)('raises the overall level to %s with %i lines in one file', (lines, level) => {
    const radius = getBlastRadius([sized('src/big.ts', lines)])

    expect(radius.fileCount.level).toBe('contained')
    expect(radius.spread.level).toBe('contained')
    expect(radius.level).toBe(level)
  })

  it('names the file with the most lines', () => {
    const files = [sized('src/a.ts', 30), sized('src/b.ts', 120), sized('src/c.ts', 5)]

    expect(getBlastRadius(files).largestFile?.filename).toBe('src/b.ts')
  })

  it.each([
    [['src/b.ts', 'src/a.ts']],
    [['src/a.ts', 'src/b.ts']],
    [['src/B.ts', 'src/a.ts']],
    [['src/a.ts', 'src/B.ts']],
  ])('breaks a tie by the first name, ignoring case: %o', (names) => {
    const files = names.map((name) => sized(name, 50))

    expect(getBlastRadius(files).largestFile?.filename).toBe('src/a.ts')
  })

  it.each([
    ['no files', []],
    ['only a test file', [sized('src/a.test.ts', 500)]],
    ['only excluded files', [sized('src/__mocks__/api.ts', 500), sized('README.md', 500)]],
    ['a file without a patch', [{ ...sized('src/huge.ts', 1), additions: 900, patch: '' }]],
  ])('is null with %s', (_, files) => {
    expect(getBlastRadius(files).largestFile).toBeNull()
  })

  it('skips excluded files, even when they are larger', () => {
    const files = [sized('test/fixtures/users.ts', 900), sized('src/a.ts', 20)]

    expect(getBlastRadius(files).largestFile).toEqual({
      filename: 'src/a.ts',
      lines: 20,
      level: 'contained',
    })
  })

  it('uses the same count as review size in the full analysis', () => {
    const analysis = analyzeDiff([sized('src/a.ts', 150), sized('src/b.ts', 60)])

    expect(analysis.reviewSize.lines).toBe(210)
    expect(analysis.blastRadius.largestFile).toEqual({
      filename: 'src/a.ts',
      lines: 150,
      level: 'moderate',
    })
  })
})
