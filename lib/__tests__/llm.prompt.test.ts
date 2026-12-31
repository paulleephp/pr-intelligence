/**
 * lib/llm/prompt.ts (S7-T3): one set of instructions, two ways to answer. The eval asks for JSON
 * to score (prompt 6, unchanged); "Ask Claude" asks for plain text, since a person reads it
 * (prompt 7; the user, 2026-12-28).
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ASK_CLAUDE_PROMPT_VERSION } from '@/lib/llm/ask-claude'
import { SNIPPET_CONTEXT } from '@/lib/llm/constants'
import { PROMPT_VERSIONS, systemPrompt } from '@/lib/llm/prompt'
import { ask, file, finding, promptOf } from './fixtures/ask-claude'

// The eval's cap per area (scripts/ai-eval/part2/constants.ts), which lib/ tests can't import.
const EVAL_MAX_PER_AREA = 5

const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex')

const PLAIN_TEXT = systemPrompt({ answerFormat: 'plain-text', context: SNIPPET_CONTEXT })
const JSON_ANSWER = systemPrompt({ answerFormat: 'json', context: SNIPPET_CONTEXT })

/** The instructions before the answer section, which is the last paragraph. */
const beforeAnswer = (prompt: string): string => prompt.slice(0, prompt.lastIndexOf('\n\n'))

describe('PROMPT_VERSIONS', () => {
  it(`gives the eval prompt 6, "Ask Claude" prompt 7 and the general review 1`, () => {
    expect(PROMPT_VERSIONS).toEqual({ json: '6', 'plain-text': '7', 'general-review': '1' })
    expect(ASK_CLAUDE_PROMPT_VERSION).toBe('7')
  })
})

describe("the eval's prompt", () => {
  // The SHA-256 of prompt 6 as release-0.8.0 built it before prompt 7 (5def6a8), for each of the
  // eval's contexts with its own cap. A change here needs a new eval prompt version.
  it.each([
    [5, 'cfe4ea5634974b958b0f7b8a64d9e09024f4f770423d2746c0a0c26fa7ce927c'],
    [15, 'e59debc138f1d590226525ea85cf76d8515a35271fe716b3cec7cf81cfff913a'],
  ])('is prompt 6 byte for byte at ±%i', (context, prompt6) => {
    const prompt = systemPrompt({
      answerFormat: 'json',
      context,
      maxPerArea: EVAL_MAX_PER_AREA,
    })

    expect(sha256(prompt)).toBe(prompt6)
  })
})

describe('the "Ask Claude" prompt', () => {
  it('asks for plain text, not JSON', () => {
    expect(PLAIN_TEXT).toContain('Answer in plain text')
    expect(PLAIN_TEXT).not.toContain('{"findings"')
  })

  // The request still comes as JSON; the answer doesn't.
  it('says "JSON" only where it describes the pull request', () => {
    expect(PLAIN_TEXT.match(/json/gi)).toEqual(['JSON'])
    expect(PLAIN_TEXT).toContain('The pull request comes as JSON')
  })

  it("differs from the eval's only in how Claude answers", () => {
    expect(beforeAnswer(PLAIN_TEXT)).toBe(beforeAnswer(JSON_ANSWER))
    expect(PLAIN_TEXT).not.toBe(JSON_ANSWER)
  })

  it('is what buildAskClaude sends', () => {
    const redirect = file('src/a.ts', '@@ -0,0 +1 @@\n+window.location.href = next')
    const prompt = promptOf(ask([redirect], [finding('R09', 'src/a.ts', 1)]))

    expect(prompt.startsWith(PLAIN_TEXT)).toBe(true)
  })
})
