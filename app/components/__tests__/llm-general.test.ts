/**
 * The general review's text (S8-C18; the user's wording, 2026-12-30): what Claude gets, and the
 * files left out, grouped by reason (app/components/_lib/llm-general.ts).
 */
import { describe, expect, it } from 'vitest'
import {
  generalReviewLine,
  groupNotIncluded,
  promptContents,
} from '@/app/components/_lib/llm-general'
import type { NotIncludedFile } from '@/lib/types/llm/ask-claude'

describe('generalReviewLine', () => {
  it('says no lines were flagged', () => {
    expect(generalReviewLine(false)).toBe(
      `No lines were flagged, so Claude gets the PR's JavaScript and TypeScript changes, without tests, for a general review.`,
    )
  })

  it('says lines were flagged, but none could be sent', () => {
    expect(generalReviewLine(true)).toBe(
      `Lines were flagged, but none could be sent here, so Claude gets the PR's JavaScript and TypeScript changes, without tests, for a general review.`,
    )
  })
})

describe('promptContents', () => {
  it.each([
    [1, false, '1 finding'],
    [3, false, '3 findings'],
    [0, true, `the PR's JavaScript and TypeScript changes, without tests`],
  ])(`reads %i sent, general %s, as "%s"`, (sentCount, general, text) => {
    expect(promptContents(sentCount, general)).toBe(text)
  })
})

describe('groupNotIncluded', () => {
  const NOT_INCLUDED: NotIncludedFile[] = [
    { file: 'src/b.ts', reason: 'no patch from GitHub' },
    { file: 'src/keys.ts', reason: 'may hold a secret' },
    { file: 'src/z.ts', reason: 'too large to fit' },
    { file: 'src/a.ts', reason: 'too large to fit' },
  ]

  it('makes one group per reason, in the reasons order, files in the PR order', () => {
    expect(groupNotIncluded(NOT_INCLUDED)).toEqual([
      {
        reason: 'too large to fit',
        line: `2 files didn't fit in the prompt and aren't included`,
        files: ['src/z.ts', 'src/a.ts'],
      },
      {
        reason: 'may hold a secret',
        line: `1 file may hold a secret and isn't included`,
        files: ['src/keys.ts'],
      },
      {
        reason: 'no patch from GitHub',
        line: `1 file has no diff from GitHub and isn't included`,
        files: ['src/b.ts'],
      },
    ])
  })

  it.each([
    ['too large to fit', `1 file didn't fit in the prompt and isn't included`],
    ['may hold a secret', `2 files may hold a secret and aren't included`],
    ['no patch from GitHub', `2 files have no diff from GitHub and aren't included`],
  ] as const)(`words "%s" for its count`, (reason, line) => {
    const count = line.startsWith('1 ') ? 1 : 2
    const files = Array.from({ length: count }, (_, i) => ({ file: `src/${i}.ts`, reason }))

    expect(groupNotIncluded(files)[0].line).toBe(line)
  })

  it('makes no group when nothing was left out', () => {
    expect(groupNotIncluded([])).toEqual([])
  })
})
