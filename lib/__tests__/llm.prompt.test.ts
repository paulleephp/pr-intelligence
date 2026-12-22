/**
 * The assessment prompt (lib/llm/prompt.ts, S7-T2). The instructions are also the text in the
 * copy and download (S7-T4), so the brief's requirements are checked in the text itself.
 */
import { describe, expect, it } from 'vitest'
import {
  ASSESSMENT_INSTRUCTIONS,
  buildAssessmentMessage,
  buildRetryMessage,
  PROMPT_VERSION,
} from '@/lib/llm/prompt'
import { PAYLOAD } from './fixtures/llm'

describe('ASSESSMENT_INSTRUCTIONS', () => {
  it.each(['confirmed', 'likely-harmless', 'worse-than-rule', 'unclear'])(
    'defines the verdict "%s"',
    (verdict) => {
      expect(ASSESSMENT_INSTRUCTIONS).toContain(`"${verdict}"`)
    },
  )

  it.each([
    ['only snippets are seen', /only short diff snippets/],
    ['unclear over guessing', /Prefer this over guessing/],
    ['the 80-word limit', /at most 80 words/],
    ['line references', /line number/],
    ['severity is left alone', /Don't assign or change a severity/],
    ['one verdict per finding id', /exactly one verdict for every finding/],
  ])('says %s', (_, text) => {
    expect(ASSESSMENT_INSTRUCTIONS).toMatch(text)
  })
})

describe('messages', () => {
  it('sends every finding as JSON', () => {
    const sent = buildAssessmentMessage(PAYLOAD)

    expect(JSON.parse(sent.slice(sent.indexOf('[')))).toEqual(PAYLOAD.findings)
  })

  it('repeats the request in the retry and adds what was wrong', () => {
    const retry = buildRetryMessage(PAYLOAD, 'no verdict for R002:src/auth.ts')

    expect(retry.startsWith(buildAssessmentMessage(PAYLOAD))).toBe(true)
    expect(retry).toContain("couldn't be used: no verdict for R002:src/auth.ts.")
  })

  it('has a prompt version', () => {
    expect(PROMPT_VERSION).toMatch(/\S/)
  })
})
