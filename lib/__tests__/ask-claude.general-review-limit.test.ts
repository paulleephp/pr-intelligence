/**
 * The general review over MAX_PROMPT_BYTES (S8-C18; the user, 2026-12-30): whole patches are added
 * in the PR's order until the next would pass the limit, a patch is never cut, and a later smaller
 * one may still fit. The prompt names each file left out. The findings prompt is never filled up:
 * ask-claude.size.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { toPreview } from '@/lib/llm/ask-claude'
import { MAX_PROMPT_BYTES } from '@/lib/llm/constants'
import { added, ask, file, plain, promptOf, SECRET_LINE } from './fixtures/ask-claude'
import { getNotIncluded, getPatchedFiles } from './fixtures/general-review'

// About 23 bytes a line in the prompt: 900 lines make a patch of about 20 KB, so two fit in 50 KB
// and a third doesn't; 3,000 lines make one that can't fit alone.
const HALF_LIMIT_LINES = 900
const OVER_LIMIT_LINES = 3_000

const getFile = (tag: string, lines: number) => file(`src/${tag}.ts`, added(plain(tag, lines)))

const FIRST = getFile('first', HALF_LIMIT_LINES)
const SECOND = getFile('second', HALF_LIMIT_LINES)
const THIRD = getFile('third', HALF_LIMIT_LINES)
const SMALL = getFile('small', 3)
const HUGE = getFile('huge', OVER_LIMIT_LINES)

/** The first and last line of a file built by getFile, as they show in its patch. */
const getEnds = (tag: string, lines: number) => [
  `+const ${tag}0 = 0`,
  `+const ${tag}${lines - 1} = `,
]

describe('the general review over the limit', () => {
  const result = ask([FIRST, SECOND, THIRD, SMALL], [])
  const prompt = promptOf(result)

  it('fills up to the limit with whole patches, then a later smaller one', () => {
    expect(result.promptBytes).toBeLessThanOrEqual(MAX_PROMPT_BYTES)
    expect(getPatchedFiles(result)).toEqual(['src/first.ts', 'src/second.ts', 'src/small.ts'])
  })

  it('never cuts a patch: each one goes in whole, or not at all', () => {
    for (const end of [
      ...getEnds('first', HALF_LIMIT_LINES),
      ...getEnds('second', HALF_LIMIT_LINES),
    ])
      expect(prompt).toContain(end)
    expect(prompt).not.toContain('const third0 = 0')
  })

  it('names the file that did not fit, in the prompt and the preview', () => {
    const left = [{ file: 'src/third.ts', reason: 'too large to fit' }]

    expect(getNotIncluded(result)).toEqual(left)
    expect(prompt).toContain(`"reason": "too large to fit"`)
    expect(toPreview(result)).toMatchObject({ available: true, notIncluded: left })
  })
})

describe('the general review with files left out for different reasons', () => {
  it('lists them in the PR order, each with its reason', () => {
    const result = ask(
      [file('src/keys.ts', added([SECRET_LINE])), HUGE, file('src/empty.ts'), SMALL],
      [],
    )

    expect(getPatchedFiles(result)).toEqual(['src/small.ts'])
    expect(getNotIncluded(result)).toEqual([
      { file: 'src/keys.ts', reason: 'may hold a secret' },
      { file: 'src/huge.ts', reason: 'too large to fit' },
      { file: 'src/empty.ts', reason: 'no patch from GitHub' },
    ])
  })
})

describe('the general review when not even one patch fits', () => {
  const result = ask([HUGE], [])

  it('is too large, with the smallest prompt it tried', () => {
    expect(result).toMatchObject({
      reason: 'too-large',
      mode: 'general-review',
      notIncluded: [{ file: 'src/huge.ts', reason: 'too large to fit' }],
    })
    expect(result.promptBytes).toBeGreaterThan(MAX_PROMPT_BYTES)
    expect(toPreview(result)).toMatchObject({ available: false, reason: 'too-large' })
  })
})
