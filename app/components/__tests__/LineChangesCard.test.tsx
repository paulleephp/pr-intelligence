/**
 * app/components/LineChangesCard.tsx: Line changes in its own card, shown once on the results page,
 * with or without findings (D16, S7-T9; was part of PRDashboard).
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { summarizePr } from '@/lib/diff/core'
import { LineChangesCard } from '../LineChangesCard'
import { FILES, mixedReport, UNSCANNED } from './fixtures'

const statValue = (label: string) => screen.getByText(label).nextElementSibling

describe('LineChangesCard', () => {
  it('is its own card, under a level-2 "Line changes" heading', () => {
    render(<LineChangesCard summary={mixedReport().analysis.prChangeSummary} />)

    expect(screen.getByRole('heading', { level: 2, name: 'Line changes' })).toBeInTheDocument()
  })

  it('shows added, removed, net and average lines per file', () => {
    render(<LineChangesCard summary={mixedReport().analysis.prChangeSummary} />)

    expect(statValue('Added')).toHaveTextContent('+20')
    expect(statValue('Removed')).toHaveTextContent('−7')
    expect(statValue('Net')).toHaveTextContent('+13')
    expect(statValue('Avg / file')).toHaveTextContent('5') // round(27 / 5)
    expect(screen.getByText('27 total')).toBeInTheDocument()
  })

  // Regression: the average used to divide by every listed file, unchanged ones included.
  it('averages lines over the files that changed, leaving out an unchanged file', () => {
    render(<LineChangesCard summary={summarizePr([FILES.high, UNSCANNED.unchanged])} />)

    expect(statValue('Avg / file')).toHaveTextContent(/^8$/) // 8 lines over 1 file, not 2
  })

  it('shows a negative net without a plus sign', () => {
    render(
      <LineChangesCard summary={summarizePr([{ ...FILES.clean, additions: 1, deletions: 9 }])} />,
    )

    expect(statValue('Net')).toHaveTextContent('-8')
  })

  it('breaks files down into added / modified / removed, with no unchanged part when there are none', () => {
    render(<LineChangesCard summary={mixedReport().analysis.prChangeSummary} />)

    expect(screen.getByText('1 added · 4 modified · 0 removed')).toBeInTheDocument()
  })

  // Regression: modified was filesChanged - added - removed, so unchanged files counted as modified.
  it('lists an unchanged file as unchanged, not modified', () => {
    render(<LineChangesCard summary={summarizePr([FILES.low, UNSCANNED.unchanged])} />)

    expect(screen.getByText('0 added · 1 modified · 0 removed · 1 unchanged')).toBeInTheDocument()
  })

  // S7.2-T9: Markdown is left out of these counts, so the line saying so sits in this card.
  describe('the Markdown line', () => {
    const summary = mixedReport().analysis.prChangeSummary

    it('shows the Markdown line under the counts', () => {
      const { container } = render(
        <LineChangesCard
          summary={summary}
          markdown={{ files: 22, specTools: [{ tool: 'openspec', folders: 4 }] }}
        />,
      )
      const line = screen.getByText(
        'Not counted: 22 Markdown files, not scanned (OpenSpec: 4 changes)',
      )

      expect(line.tagName).toBe('P')
      expect(container.querySelector('section')?.lastElementChild).toBe(line)
    })

    it('has no Markdown line when the PR has no Markdown', () => {
      const { container } = render(<LineChangesCard summary={summary} />)

      expect(container).not.toHaveTextContent('Not counted')
      expect(container).not.toHaveTextContent('Markdown')
    })

    // An all-Markdown PR: the counts are zeros and the line explains why.
    it('shows the line with zero counts for an all-Markdown PR', () => {
      render(<LineChangesCard summary={summarizePr([])} markdown={{ files: 2 }} />)

      expect(screen.getByText('Not counted: 2 Markdown files, not scanned')).toBeInTheDocument()
      expect(statValue('Added')).toHaveTextContent('+0')
    })
  })

  it.each([
    ['no files', []],
    ['only unchanged files', [UNSCANNED.unchanged]],
  ])('renders zeros, not NaN, for a PR with %s', (_, files) => {
    const { container } = render(<LineChangesCard summary={summarizePr(files)} />)

    expect(container.innerHTML).not.toContain('NaN')
    expect(container.innerHTML).not.toContain('Infinity')
    expect(statValue('Avg / file')).toHaveTextContent(/^0$/)
  })
})
