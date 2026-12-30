/**
 * The question the page shows for each rule whose findings may be sent (S7-T4; the user,
 * 2026-12-29; lib/shared/ask-claude-questions.ts). The rules that have an area in the prompt
 * (lib/llm/areas.ts) are the ones that need a question.
 */
import { describe, expect, it } from 'vitest'
import { AREAS } from '@/lib/llm/areas'
import { ASK_CLAUDE_QUESTIONS } from '@/lib/shared/ask-claude-questions'

describe('ASK_CLAUDE_QUESTIONS', () => {
  it('has a question for every rule with an area, and no other', () => {
    expect(Object.keys(ASK_CLAUDE_QUESTIONS).sort()).toEqual(Object.keys(AREAS).sort())
  })

  it.each(Object.entries(ASK_CLAUDE_QUESTIONS))('asks one question for %s', (_, question) => {
    expect(question).toMatch(/^[A-Z][^?]*\?$/)
  })
})
