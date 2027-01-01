/**
 * "Ask Claude": a prompt over MAX_PROMPT_BYTES UTF-8 bytes is too large, with no trimming. The
 * prompt is sized exactly by the PR's title, which is never cut and shows once in the request.
 */
import { describe, expect, it } from 'vitest'
import { toPreview } from '@/lib/llm/ask-claude'
import { MAX_PROMPT_BYTES } from '@/lib/llm/constants'
import { added, ask, file, finding } from './fixtures/ask-claude'

const REDIRECT = file('src/redirect.ts', added(['window.location.href = next']))
const FINDING = finding('R09', 'src/redirect.ts', 1)

// One title line of short words, under the detectors' line limit, so the title is sent.
const TITLE_LINE = 'fix '.repeat(50).trimEnd()

/**
 * The PR with a title of `lineCount` full lines, then a last line of `length` ASCII characters
 * and `tail`. Only the last line changes, so each character of it adds one byte.
 */
const withTitle = (lineCount: number, length: number, tail = '') => {
  const lastLine = `${'fix '.repeat(length).slice(0, length)}${tail}`
  const title = [...Array(lineCount).fill(TITLE_LINE), lastLine].join('\n')

  return ask([REDIRECT], [FINDING], { title })
}

const sizeOf = (result: ReturnType<typeof withTitle>) => result.promptBytes ?? 0

// How many full lines leave room for a last line of at least 10 characters under the limit.
const LINE_BYTES = sizeOf(withTitle(1, 0)) - sizeOf(withTitle(0, 0))
const LINES = Math.floor((MAX_PROMPT_BYTES - 10 - sizeOf(withTitle(0, 0))) / LINE_BYTES)

// The last line's length that makes the prompt exactly MAX_PROMPT_BYTES.
const AT_LIMIT = MAX_PROMPT_BYTES - sizeOf(withTitle(LINES, 0))
const withLastLine = (length: number, tail = '') => withTitle(LINES, length, tail)

describe('the prompt size limit', () => {
  it('measures the padding one byte per ASCII character', () => {
    expect(sizeOf(withLastLine(11)) - sizeOf(withLastLine(10))).toBe(1)
  })

  it(`offers a prompt of exactly ${MAX_PROMPT_BYTES} bytes`, () => {
    const result = withLastLine(AT_LIMIT)

    expect(result).toMatchObject({ promptBytes: MAX_PROMPT_BYTES, promptChars: MAX_PROMPT_BYTES })
    expect('prompt' in result).toBe(true)
  })

  it('refuses one byte over, as too large, with its sizes and outcomes', () => {
    const result = withLastLine(AT_LIMIT + 1)

    expect(result).toEqual({
      reason: 'too-large',
      promptBytes: MAX_PROMPT_BYTES + 1,
      promptChars: MAX_PROMPT_BYTES + 1,
      mode: 'findings',
      findings: [expect.objectContaining({ id: 'R09:src/redirect.ts', outcome: 'sent' })],
    })
    expect(toPreview(result)).toMatchObject({ available: false, reason: 'too-large' })
  })

  // Bytes, not characters: "é" is 2 bytes in 1 character, "😀" 4 bytes in 2 characters.
  it.each([
    ['é', 2],
    ['😀', 4],
  ])('counts "%s" as %i bytes, so the prompt is too large by bytes alone', (char, bytes) => {
    const result = withLastLine(AT_LIMIT - bytes + 1, char)

    expect(new TextEncoder().encode(char)).toHaveLength(bytes)
    expect(result).toMatchObject({
      reason: 'too-large',
      promptBytes: MAX_PROMPT_BYTES + 1,
      promptChars: MAX_PROMPT_BYTES + 1 - bytes + char.length,
    })
    expect(result.promptChars).toBeLessThanOrEqual(MAX_PROMPT_BYTES)
  })

  it('offers a multi-byte prompt at the limit', () => {
    const result = withLastLine(AT_LIMIT - 2, 'é')

    expect(result).toMatchObject({
      promptBytes: MAX_PROMPT_BYTES,
      promptChars: MAX_PROMPT_BYTES - 1,
    })
    expect('prompt' in result).toBe(true)
  })
})
