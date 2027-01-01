/**
 * "Download prompt" (S8-C17): the file's name (app/components/_lib/llm-download.ts). What it holds,
 * the prompt as copied: AskPanel.copy.test.tsx.
 */
import { describe, expect, it } from 'vitest'
import { downloadFileName } from '@/app/components/_lib/llm-download'
import { mixedReport } from './report-fixtures'

describe('downloadFileName', () => {
  it('names the Markdown file after the repository and the PR number', () => {
    expect(downloadFileName(mixedReport())).toBe('prrev-owner-repo-123.md')
  })
})
