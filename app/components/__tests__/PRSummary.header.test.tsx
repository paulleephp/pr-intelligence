/**
 * PRSummary's header (D16, S7-T9): the project linked to its repository before the PR number,
 * and when the PR was opened, as a UTC date with the full timestamp on hover.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PRSummary } from '../PRSummary'
import { buildReport, FILES } from './report-fixtures'

const PR_URL = 'https://github.com/owner/repo/pull/123'

const renderSummary = (createdAt = '2026-12-03T14:22:00Z') =>
  render(<PRSummary report={buildReport([FILES.clean], { createdAt })} />)

/** The line with the author's login and, when the date parses, when the PR was opened. */
const authorLine = () => screen.getByText(/^@user/)

describe('PRSummary header', () => {
  it('starts the PR line with the project, linked to the repository in a new tab', () => {
    renderSummary()
    const link = screen.getByRole('link', { name: 'owner/repo' })

    expect(link).toHaveAttribute('href', 'https://github.com/owner/repo')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    expect(link.parentElement).toHaveTextContent(/^owner\/repo · PR #123 · Open$/)
  })

  it('links only the title to the PR', () => {
    renderSummary()
    const toPr = screen.getAllByRole('link').filter((a) => a.getAttribute('href') === PR_URL)

    expect(toPr).toHaveLength(1)
    expect(toPr[0].closest('h2')).toHaveTextContent('Test PR')
  })

  it('says when the PR was opened, with the full UTC timestamp on hover', () => {
    renderSummary()
    const time = authorLine().querySelector('time')

    expect(authorLine()).toHaveTextContent(/^@user · opened Dec 3, 2026$/)
    expect(time).toHaveTextContent(/^Dec 3, 2026$/)
    expect(time).toHaveAttribute('dateTime', '2026-12-03T14:22:00Z')
    expect(time).toHaveAttribute('title', 'December 3, 2026, 14:22 UTC')
  })

  // UTC, so every visitor sees the same day: 23:30 in New York is already the 4th in UTC.
  it('shows the date in UTC, whatever the offset in createdAt', () => {
    renderSummary('2026-12-03T23:30:00-05:00')

    expect(authorLine()).toHaveTextContent(/opened Dec 4, 2026$/)
    expect(authorLine().querySelector('time')).toHaveAttribute(
      'title',
      'December 4, 2026, 04:30 UTC',
    )
  })

  it.each(['', 'not a date'])('leaves out "· opened" when createdAt is %j', (createdAt) => {
    renderSummary(createdAt)

    expect(authorLine()).toHaveTextContent(/^@user$/)
    expect(document.querySelector('time')).toBeNull()
  })
})
