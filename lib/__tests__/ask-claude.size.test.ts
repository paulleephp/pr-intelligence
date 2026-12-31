/**
 * "Ask Claude" (S7-T1, S7-T5): a prompt over MAX_PROMPT_BYTES UTF-8 bytes is too large, with no
 * trimming. The prompt is sized exactly by a listed file with no patch, whose name only shows in
 * the file list, once: each ASCII character of the name adds one byte.
 */
import { describe, expect, it } from 'vitest'
import { toPreview } from '@/lib/llm/ask-claude'
import { MAX_PROMPT_BYTES } from '@/lib/llm/constants'
import { added, ask, file, finding } from './fixtures/ask-claude'

const REDIRECT = file('src/redirect.ts', added(['window.location.href = next']))
const FINDING = finding('R09', 'src/redirect.ts', 1)

/** The PR with a padding file whose name is `length` characters of `fill`, then `tail`. */
const withName = (length: number, tail = '') =>
  ask([REDIRECT, file(`src/${'a'.repeat(length)}${tail}.ts`)], [FINDING])

const sizeOf = (result: ReturnType<typeof withName>) => result.promptBytes ?? 0

// The name length that makes the prompt exactly MAX_PROMPT_BYTES.
const START = 40_000
const AT_LIMIT = START + MAX_PROMPT_BYTES - sizeOf(withName(START))

describe('the prompt size limit', () => {
  it('measures the padding one byte per ASCII character', () => {
    expect(sizeOf(withName(START + 1)) - sizeOf(withName(START))).toBe(1)
  })

  it(`offers a prompt of exactly ${MAX_PROMPT_BYTES} bytes`, () => {
    const result = withName(AT_LIMIT)

    expect(result).toMatchObject({ promptBytes: MAX_PROMPT_BYTES, promptChars: MAX_PROMPT_BYTES })
    expect('prompt' in result).toBe(true)
  })

  it('refuses one byte over, as too large, with its sizes and outcomes', () => {
    const result = withName(AT_LIMIT + 1)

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
    const result = withName(AT_LIMIT - bytes + 1, char)

    expect(new TextEncoder().encode(char)).toHaveLength(bytes)
    expect(result).toMatchObject({
      reason: 'too-large',
      promptBytes: MAX_PROMPT_BYTES + 1,
      promptChars: MAX_PROMPT_BYTES + 1 - bytes + char.length,
    })
    expect(result.promptChars).toBeLessThanOrEqual(MAX_PROMPT_BYTES)
  })

  it('offers a multi-byte prompt at the limit', () => {
    const result = withName(AT_LIMIT - 2, 'é')

    expect(result).toMatchObject({
      promptBytes: MAX_PROMPT_BYTES,
      promptChars: MAX_PROMPT_BYTES - 1,
    })
    expect('prompt' in result).toBe(true)
  })
})
