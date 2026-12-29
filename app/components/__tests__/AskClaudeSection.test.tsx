/**
 * "AI assessment" (S7-T4; D25, D33, D34; design/ai-states.html): each state of the section, and
 * the lists of findings sent and not sent. The panel's actions: AskPanel.test.tsx.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AskClaudeSection } from '../ask-claude/AskClaudeSection'
import {
  getAllDeterministicReport,
  getHeldBackReport,
  getNoFindingsReport,
  getPrivateReport,
  getReadyReport,
  getReviewSizeOnlyReport,
  getTooLargeReport,
  replaceOutcome,
} from './ask-claude-fixtures'
import { mixedReport } from './fixtures'

const ASK = { name: 'Ask Claude' }
const RESULTS_COMPLETE = 'The rule results above are complete.'

/** Each list's heading as shown, with its count: "Will be sent (2)". */
const getListTitles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent)

/** The items of the list under a heading. */
const getListItems = (title: string) => {
  const heading = screen.getByRole('heading', { level: 3, name: new RegExp(`^${title}`) })
  return within(heading.parentElement as HTMLElement).getAllByRole('listitem')
}

describe('AskClaudeSection - ready', () => {
  it('offers Claude for the findings it will send, and lists those not sent', () => {
    render(<AskClaudeSection report={mixedReport()} />)

    expect(screen.getByRole('heading', { level: 2, name: 'AI assessment' })).toBeInTheDocument()
    expect(screen.getByText(/Claude can help judge the 2 below\./)).toBeInTheDocument()
    expect(getListTitles()).toEqual([
      'Will be sent (2)',
      'Not sent, for security reasons (1)',
      'Not sent, on purpose (1)',
    ])
    expect(screen.getByText('2 findings, with our instructions')).toBeInTheDocument()
    expect(screen.getByRole('button', ASK)).toBeInTheDocument()
    // In the panel and in the closed dialog.
    expect(screen.getAllByText('Use Claude at your own risk.')).toHaveLength(2)
  })

  it('shows each finding with its severity, rule, place and reason', () => {
    render(<AskClaudeSection report={mixedReport()} />)
    const [first] = getListItems('Will be sent')

    expect(first).toHaveTextContent('R07')
    expect(first).toHaveTextContent('src/users/password.ts:1')
    expect(first).toHaveTextContent('Did hashing get weaker (lower cost factor, faster algorithm)?')
    expect(within(first).getByText(/medium/i)).toBeInTheDocument()
  })

  it('says the prompt is filled in for a short prompt', () => {
    render(<AskClaudeSection report={getReadyReport(14_000)} />)

    expect(screen.getByText(/Claude opens with the prompt ready\./)).toBeInTheDocument()
    expect(screen.queryByText(/too long to fill in/)).toBeNull()
  })

  it('says the visitor pastes a long prompt', () => {
    render(<AskClaudeSection report={getReadyReport(14_001)} />)

    expect(screen.getByText('This prompt is too long to fill in for you.')).toBeInTheDocument()
    expect(screen.queryByText(/Claude opens with the prompt ready\./)).toBeNull()
  })

  // D34: in the page's order, each with its note.
  it('lists line-not-found findings last, under their own heading', () => {
    const report = replaceOutcome(mixedReport(), 2, 'line-not-found')
    render(<AskClaudeSection report={report} />)

    expect(getListTitles().at(-1)).toBe('Not sent, line not found (1)')
    expect(screen.getByText(/couldn't find these findings' lines in the patch/)).toBeInTheDocument()
    expect(getListItems('Not sent, line not found')[0]).toHaveTextContent(
      'Not sent: Line not found in the diff',
    )
  })
})

describe('AskClaudeSection - states with no button', () => {
  it('says AI is not available for a private repository', () => {
    render(<AskClaudeSection report={getPrivateReport()} />)

    expect(
      screen.getByText("AI assessment isn't available for private repositories"),
    ).toBeInTheDocument()
    expect(
      screen.getByText(`${RESULTS_COMPLETE} Nothing from this PR is sent to AI.`),
    ).toBeInTheDocument()
    expect(getListTitles()).toEqual([])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says the rules found nothing when there are no findings', () => {
    render(<AskClaudeSection report={getNoFindingsReport()} />)

    expect(
      screen.getByText('Nothing to send to Claude: the rules found nothing.'),
    ).toBeInTheDocument()
    expect(getListTitles()).toEqual([])
    expect(screen.queryByRole('button')).toBeNull()
  })

  // The page counts R04 as a finding, so "the rules found nothing" would be false (#291 review).
  it("doesn't say the rules found nothing when R04 is the only finding", () => {
    render(<AskClaudeSection report={getReviewSizeOnlyReport()} />)

    expect(
      screen.getByText("AI wouldn't add anything for this PR: all findings are deterministic"),
    ).toBeInTheDocument()
    expect(screen.queryByText(/the rules found nothing/)).toBeNull()
    expect(getListTitles()).toEqual(['Not sent, on purpose (1)'])
    const [item] = getListItems('Not sent, on purpose')
    expect(item).toHaveTextContent('Review size: 120 lines to review')
    expect(item).toHaveTextContent('Whole PR')
  })

  it('says every finding is deterministic, and lists them', () => {
    render(<AskClaudeSection report={getAllDeterministicReport()} />)

    expect(
      screen.getByText("AI wouldn't add anything for this PR: all findings are deterministic"),
    ).toBeInTheDocument()
    expect(getListTitles()).toEqual(['Not sent, on purpose (1)'])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says nothing can be sent, and lists why for each finding', () => {
    render(<AskClaudeSection report={getHeldBackReport()} />)

    expect(screen.getByText('Nothing in this PR can be sent to AI')).toBeInTheDocument()
    expect(screen.getByText(/The lists below show why for each one\./)).toBeInTheDocument()
    expect(getListTitles()).toEqual([
      'Not sent, for security reasons (3)',
      'Not sent, on purpose (1)',
    ])
    // The user's wording, 2026-12-29.
    expect(
      screen.getByText(
        /^Only the PR's title and description, the names of its JavaScript and TypeScript files and code from them, from public repositories, are sent\./,
      ),
    ).toBeInTheDocument()
    const labels = getListItems('Not sent, for security reasons').map((item) => item.textContent)
    expect(labels).toEqual([
      expect.stringContaining('Anything that looks like a secret is left out'),
      expect.stringContaining('Not sent: file with a possible secret'),
      expect.stringContaining('Not sent: config, environment or migration file'),
    ])
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says a prompt over the limit is too large, with its size rounded up', () => {
    render(<AskClaudeSection report={getTooLargeReport(58_400)} />)

    expect(screen.getByText('Too large to ask Claude or copy (over 50 KB)')).toBeInTheDocument()
    expect(
      screen.getByText(`The prompt for 1 finding comes to 59 KB. ${RESULTS_COMPLETE}`),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByText(/^Will be sent/)).toBeNull()
  })

  it('reads one byte over the limit as 51 KB, never as at it', () => {
    render(<AskClaudeSection report={getTooLargeReport(50_001)} />)

    expect(screen.getByText(/comes to 51 KB\./)).toBeInTheDocument()
  })
})
