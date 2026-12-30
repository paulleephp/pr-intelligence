// @vitest-environment node
/**
 * "Ask Claude" and the prerender (S7-T4): nothing AI-related is in the prerendered page, and the
 * section renders on a server with no browser globals. The clipboard, the dialog and the Claude
 * link only run in event handlers. Node, not happy-dom: any window, document or navigator read
 * while rendering throws here.
 */
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  getAllDeterministicReport,
  getHeldBackReport,
  getNoFindingsReport,
  getPrivateReport,
  getReadyReport,
  getTooLargeReport,
} from '@/app/components/__tests__/ask-claude-fixtures'
import { AskClaudeSection } from '@/app/components/ask-claude/AskClaudeSection'
import { PAGES, render } from '../entry-server'

describe('"Ask Claude" without browser globals', () => {
  it('runs with no window, document, navigator or clipboard', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
    expect(typeof navigator === 'undefined' || navigator.clipboard === undefined).toBe(true)
  })

  it.each([
    ['ready', getReadyReport()],
    ['long prompt', getReadyReport(14_001)],
    ['private', getPrivateReport()],
    ['no findings', getNoFindingsReport()],
    ['all deterministic', getAllDeterministicReport()],
    ['held back', getHeldBackReport()],
    ['too large', getTooLargeReport()],
  ])('renders the %s state to HTML', (_, report) => {
    const html = renderToString(<AskClaudeSection report={report} />)

    expect(html).toContain('AI assessment')
  })

  // The link exists only once the prompt arrives, after a click.
  it('renders the dialog closed, with no prompt and no Claude link', () => {
    const html = renderToString(<AskClaudeSection report={getReadyReport()} />)

    expect(html).toMatch(/<dialog(?![^>]*\sopen)[^>]*>/)
    expect(html).not.toContain('claude.ai')
    expect(html).toContain('Getting the prompt…')
  })

  it.each(Object.keys(PAGES) as (keyof typeof PAGES)[])(
    'leaves the section out of the prerendered %s page',
    (page) => {
      const html = render(page)

      expect(html).not.toContain('AI assessment')
      expect(html).not.toContain('<dialog')
      expect(html).not.toContain('claude.ai')
    },
  )
})
