/**
 * "Ask Claude" (S7-T4): the Claude link at the 14,000-character line, and Download JSON's file
 * (app/components/_lib/ask-claude.ts). The lists and states: ask-claude.test.ts.
 */
import { describe, expect, it } from 'vitest'
import {
  buildClaudeUrl,
  buildDownloadJson,
  CLAUDE_NEW_CHAT_URL,
  downloadFileName,
  isLongPrompt,
} from '@/app/components/_lib/ask-claude'
import { MAX_LINK_CHARS } from '@/lib/shared/ask-claude-limits'
import { mixedReport } from './fixtures'

describe('isLongPrompt', () => {
  it(`fits ${MAX_LINK_CHARS} characters in the link, not one more`, () => {
    expect(MAX_LINK_CHARS).toBe(14_000)
    expect(isLongPrompt(MAX_LINK_CHARS)).toBe(false)
    expect(isLongPrompt(MAX_LINK_CHARS + 1)).toBe(true)
  })
})

describe('buildClaudeUrl', () => {
  const getTextOfLength = (length: number) => 'a b'.repeat(length).slice(0, length)

  it(`puts a prompt of ${MAX_LINK_CHARS} characters in q, with spaces as %20`, () => {
    const prompt = getTextOfLength(MAX_LINK_CHARS)
    const url = buildClaudeUrl(prompt)

    expect(url.startsWith(`${CLAUDE_NEW_CHAT_URL}?q=`)).toBe(true)
    expect(url).toContain('a%20b')
    expect(url).not.toContain('+')
    expect(new URL(url).searchParams.get('q')).toBe(prompt)
  })

  it('opens an empty chat for a prompt one character longer', () => {
    expect(buildClaudeUrl(getTextOfLength(MAX_LINK_CHARS + 1))).toBe('https://claude.ai/new')
  })

  it('encodes characters that would end or change the query', () => {
    const prompt = 'a+b & c=d #e\n"f" 100% ✓'
    const url = new URL(buildClaudeUrl(prompt))

    expect(url.search).not.toMatch(/[ &#+\n"]/)
    expect(url.hash).toBe('')
    expect(url.searchParams.get('q')).toBe(prompt)
  })
})

describe('download', () => {
  it('names the file after the repository and the PR number', () => {
    expect(downloadFileName(mixedReport())).toBe('prrev-owner-repo-123.json')
  })

  it('holds the prompt, its version and the PR link, indented', () => {
    const json = buildDownloadJson(mixedReport(), 'The prompt', '7')

    expect(JSON.parse(json)).toEqual({
      promptVersion: '7',
      pr: { url: 'https://github.com/owner/repo/pull/123' },
      prompt: 'The prompt',
    })
    expect(Object.keys(JSON.parse(json))).toEqual(['promptVersion', 'pr', 'prompt'])
    expect(json).toContain('\n  "pr": {\n    "url"')
  })
})
