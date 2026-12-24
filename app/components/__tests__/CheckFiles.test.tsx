/**
 * CheckFiles (S7.2-T15 step 3, D27, D28, design/many-findings.html): R002's findings as one block
 * per file, identical lines of code sharing a row, styled like a diff and without line numbers.
 * The grouping rules are in auth-checks.test.ts, the file links in CheckFiles.links.test.tsx.
 * How it looks is for the user to check in a browser.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CheckFiles } from '../report/CheckFiles'
import { authFinding as f } from './check-fixtures'

const rowOf = (code: string) =>
  screen
    .getByText((_, el) => el?.tagName === 'CODE' && el.textContent?.endsWith(code) === true)
    .closest('li') as HTMLElement

describe('CheckFiles', () => {
  it('shows each file with its tally, most findings first', () => {
    render(
      <CheckFiles
        findings={[
          f('src/one.ts', 'removed', 1),
          f('src/two.ts', 'removed', 1),
          f('src/two.ts', 'changed', 5),
        ]}
      />,
    )

    const tallies = screen.getAllByText(/check|removed|changed/, { selector: 'span.shrink-0' })
    expect(tallies.map((t) => t.textContent)).toEqual(['1 removed · 1 changed', '1 check removed'])
  })

  it('shows a single finding as plain text and two or more as a High pill', () => {
    render(
      <CheckFiles
        findings={[f('a.ts', 'removed', 1), f('b.ts', 'removed', 1), f('b.ts', 'removed', 9)]}
      />,
    )

    expect(screen.getByText('2 checks removed')).toHaveClass('rounded-full', 'text-sev-high')
    expect(screen.getByText('1 check removed')).not.toHaveClass('rounded-full')
    expect(screen.getByText('1 check removed')).toHaveClass('text-faint')
  })

  it('marks a removed row with a red, hidden "−" and a screen-reader "Removed: " label', () => {
    render(<CheckFiles findings={[f('a.ts', 'removed', 88, 'if (!ok) {')]} />)
    const row = rowOf('if (!ok) {')

    expect(row).toHaveClass('bg-diff-removed-bg')
    expect(within(row).getByText('−')).toHaveAttribute('aria-hidden', 'true')
    expect(within(row).getByText('−')).toHaveClass('text-status-removed')
    expect(within(row).getByText('Removed:')).toHaveClass('sr-only')
    expect(row.querySelector('code')?.textContent).toBe('Removed: if (!ok) {')
  })

  it('marks a changed row with a green, hidden "+" and "Changed: "', () => {
    render(<CheckFiles findings={[f('a.ts', 'changed', 52, 'if (!ok2) {')]} />)
    const row = rowOf('if (!ok2) {')

    expect(row).toHaveClass('bg-diff-added-bg')
    expect(within(row).getByText('+')).toHaveAttribute('aria-hidden', 'true')
    expect(within(row).getByText('+')).toHaveClass('text-status-added')
    expect(within(row).getByText('Changed:')).toHaveClass('sr-only')
  })

  it('marks an added @Public() with an amber "!" and a hidden "makes route public" tag', () => {
    render(<CheckFiles findings={[f('a.ts', 'removed', 7, '@Public()', 'line')]} />)
    const row = rowOf('@Public()')

    expect(row).toHaveClass('bg-diff-warning-bg')
    expect(within(row).getByText('!')).toHaveAttribute('aria-hidden', 'true')
    expect(within(row).getByText('!')).toHaveClass('text-diff-warning')
    expect(within(row).getByText('makes route public')).toHaveAttribute('aria-hidden', 'true')
    expect(row.querySelector('code')?.textContent).toBe('Added, makes the route public: @Public()')
    expect(screen.getByText('1 route made public')).toBeInTheDocument()
  })

  it('has the tag only on a route made public', () => {
    render(
      <CheckFiles findings={[f('a.ts', 'removed', 1, 'gone'), f('a.ts', 'changed', 2, 'edit')]} />,
    )

    expect(screen.queryByText('makes route public')).not.toBeInTheDocument()
  })

  it('shows no line numbers', () => {
    render(<CheckFiles findings={[f('a.ts', 'removed', 88, 'x'), f('a.ts', 'changed', 52, 'y')]} />)

    expect(screen.queryByText(/\b(88|52)\b/)).not.toBeInTheDocument()
    expect(screen.queryByText(/line/i)).not.toBeInTheDocument()
  })

  it('shows a hidden "N×" with "Appears N times" only for a line that appears 2 or more times', () => {
    render(
      <CheckFiles
        findings={[
          f('a.ts', 'removed', 31, 'twice'),
          f('a.ts', 'removed', 14, 'twice'),
          f('a.ts', 'removed', 2, 'once'),
        ]}
      />,
    )

    expect(within(rowOf('twice')).getByText('2×')).toHaveAttribute('aria-hidden', 'true')
    expect(within(rowOf('twice')).getByText('Appears 2 times')).toHaveClass('sr-only')
    expect(within(rowOf('once')).queryByText(/×|Appears/)).not.toBeInTheDocument()
  })

  it('shows 5 rows and puts the rest behind "Show N more"', () => {
    render(
      <CheckFiles
        findings={[1, 2, 3, 4, 5, 6, 7].map((n) => f('a.ts', 'removed', n, `line ${n}`))}
      />,
    )

    const details = screen.getByText('Show 2 more').closest('details') as HTMLElement
    expect(details).not.toHaveAttribute('open')
    expect(within(details).getByText('Show fewer')).toBeInTheDocument()
    expect(
      within(details)
        .getAllByRole('listitem')
        .map((li) => li.querySelector('code')?.textContent),
    ).toEqual(['Removed: line 6', 'Removed: line 7'])
    expect(rowOf('line 5').closest('details')).toBeNull()
  })

  it('has no "Show more" with exactly 5 rows', () => {
    const { container } = render(
      <CheckFiles findings={[1, 2, 3, 4, 5].map((n) => f('a.ts', 'removed', n, `line ${n}`))} />,
    )

    expect(container.querySelector('details')).toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
  })
})
