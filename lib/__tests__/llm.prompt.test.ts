/**
 * lib/llm/prompt.ts: one set of instructions, two ways to answer. The eval asks for JSON to score
 * (prompt 7); "Ask Claude" asks for plain text, since a person reads it (prompt 8).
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
  it(`gives the eval prompt 7, "Ask Claude" prompt 8 and the general review 2`, () => {
    expect(PROMPT_VERSIONS).toEqual({ json: '7', 'plain-text': '8', 'general-review': '2' })
    expect(ASK_CLAUDE_PROMPT_VERSION).toBe('8')
  })
})

describe("the eval's prompt", () => {
  // The SHA-256 of prompt 7, measured from the code, for each of the eval's contexts with its own
  // cap. A change here needs a new eval prompt version.
  it.each([
    [5, 'd847812ab4c863010df3dc13f0995ba425a3c3d603e223f14dbc136a37695ebb'],
    [15, 'e4043fdd1cd038b376a7886ae948f885d9fe6838723824275831cc6f987b1746'],
  ])('is prompt 7 byte for byte at ±%i', (context, prompt7) => {
    const prompt = systemPrompt({
      answerFormat: 'json',
      context,
      maxPerArea: EVAL_MAX_PER_AREA,
    })

    expect(sha256(prompt)).toBe(prompt7)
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
    const prompt = promptOf(ask([redirect], [finding('R07', 'src/a.ts', 1)]))

    expect(prompt.startsWith(PLAIN_TEXT)).toBe(true)
  })
})
