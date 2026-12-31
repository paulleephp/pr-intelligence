/**
 * The "Ask Claude" prompts stay byte for byte the same when their numbers become named constants
 * (S8-C22), so their prompt versions (7 and 1) don't change. The eval's prompt 6 has its own
 * check in llm.prompt.test.ts.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { SNIPPET_CONTEXT } from '@/lib/llm/constants'
import { systemPrompt } from '@/lib/llm/prompt'
import { generalReviewMessage } from '@/lib/llm/prompt-general'
import type { GeneralReviewRequest } from '@/lib/types/llm/message'

const getSha256 = (text: string): string => createHash('sha256').update(text).digest('hex')

const EMPTY_REQUEST: GeneralReviewRequest = {
  pr: {},
  changedFiles: [],
  patches: [],
}

// The SHA-256 of each prompt as release-0.8.0 built it before S8-C22 (f93c447).
const PROMPT_SHA256 = {
  findings: 'b1b7d7d7d5d09c1cbbdbdf57645a1feedc597e6477e0e1bd1b27524c789bf3be',
  generalNothing: '75a6bd084cdb24e6121fc203162c026d89b421a5b55de69a0da3dbb913838f35',
  generalHeldBack: '50fcbcc23b84c69b88586ff7f507c58978dde0f1f6ac3b1fbc695fa9542c3eb3',
}

describe('the "Ask Claude" prompts after S8-C22', () => {
  it('keeps the findings prompt (7) byte for byte', () => {
    const prompt = systemPrompt({ answerFormat: 'plain-text', context: SNIPPET_CONTEXT })

    expect(getSha256(prompt)).toBe(PROMPT_SHA256.findings)
  })

  it.each([
    ['nothing was flagged', false, PROMPT_SHA256.generalNothing],
    ['every finding was held back', true, PROMPT_SHA256.generalHeldBack],
  ])('keeps the general review prompt (1) byte for byte when %s', (_, heldBack, sha256) => {
    const prompt = generalReviewMessage(EMPTY_REQUEST, heldBack)

    expect(getSha256(prompt)).toBe(sha256)
  })
})
