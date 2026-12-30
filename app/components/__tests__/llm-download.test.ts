/**
 * "Ask Claude" (S7-T4): Download JSON's file name and contents
 * (app/components/_lib/llm-download.ts).
 */
import { describe, expect, it } from 'vitest'
import { buildDownloadJson, downloadFileName } from '@/app/components/_lib/llm-download'
import { mixedReport } from './fixtures'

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
