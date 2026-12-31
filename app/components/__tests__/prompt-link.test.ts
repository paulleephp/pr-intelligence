/**
 * "Ask Claude" (S7-T4): the prompt link, with the prompt in it up to the 14,000-character line
 * (app/components/_lib/prompt-link.ts). Where that line is decided: llm-view.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { buildPromptUrl, CLAUDE_NEW_CHAT_URL } from '@/app/components/_lib/prompt-link'
import { MAX_LINK_CHARS } from '@/lib/shared/ask-claude-limits'

describe('buildPromptUrl', () => {
  const getTextOfLength = (length: number) => 'a b'.repeat(length).slice(0, length)

  it(`puts a prompt of ${MAX_LINK_CHARS} characters in q, with spaces as %20`, () => {
    const prompt = getTextOfLength(MAX_LINK_CHARS)
    const url = buildPromptUrl(prompt)

    expect(url.startsWith(`${CLAUDE_NEW_CHAT_URL}?q=`)).toBe(true)
    expect(url).toContain('a%20b')
    expect(url).not.toContain('+')
    expect(new URL(url).searchParams.get('q')).toBe(prompt)
  })

  it('opens an empty chat for a prompt one character longer', () => {
    expect(buildPromptUrl(getTextOfLength(MAX_LINK_CHARS + 1))).toBe('https://claude.ai/new')
  })

  it('encodes characters that would end or change the query', () => {
    const prompt = `a+b & c=d #e\n"f" 100% ✓`
    const url = new URL(buildPromptUrl(prompt))

    expect(url.search).not.toMatch(/[ &#+\n"]/)
    expect(url.hash).toBe('')
    expect(url.searchParams.get('q')).toBe(prompt)
  })
})
