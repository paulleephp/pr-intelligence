/**
 * RiskIndicator (S7.2-T15 step 3, D27, D28): a rule whose findings carry a removed/changed marker
 * (R02) opens to CheckFiles' file blocks; a rule without one, or an analysis cached before the
 * markers, keeps the plain filename and message list.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { PRAggregate } from '@/lib/types/pr/metadata'
import { RiskIndicator } from '../RiskIndicator'
import { authFinding } from './check-fixtures'

const aggregateOf = (findings: Pattern[]): PRAggregate => ({
  findings,
  totalFindings: 1,
  severityCounts: { low: 0, medium: 0, high: 1, critical: 0 },
  ruleCounts: [
    {
      ruleId: 'R02',
      condition: 'Authentication check removed or changed',
      severity: 'high',
      count: 1,
      ...(findings.length > 1 && { findingCount: findings.length }),
    },
  ],
  fileSeverity: { 'src/a.ts': 'high' },
  fileSeverityCounts: { low: 0, medium: 0, high: 1, critical: 0 },
  overallSeverity: 'high',
})

const ruleDetails = () =>
  screen.getByText('Authentication check removed or changed').closest('details') as HTMLElement

describe('RiskIndicator: R02 file blocks', () => {
  it('opens to file blocks when the findings have change markers', () => {
    render(
      <RiskIndicator
        aggregate={aggregateOf([
          authFinding('src/a.ts', 'removed', 14, 'if (!ok) {'),
          authFinding('src/a.ts', 'removed', 31, 'if (!ok) {'),
          authFinding('src/a.ts', 'changed', 52, 'if (!ok2) {'),
        ])}
      />,
    )
    const details = ruleDetails()

    expect(
      within(details).getByText(/^Changes this PR makes to authorization:/),
    ).toBeInTheDocument()
    expect(within(details).getByText('3 changes')).toBeInTheDocument()
    expect(within(details).getByText('2×')).toBeInTheDocument()
    expect(within(details).queryByText(/check removed in src\/a\.ts/)).not.toBeInTheDocument()
  })

  it('names the checks under the rule from findingCount, and not without it', () => {
    const { unmount } = render(
      <RiskIndicator
        aggregate={aggregateOf([
          authFinding('src/a.ts', 'removed', 1),
          authFinding('src/a.ts', 'removed', 2),
        ])}
      />,
    )
    expect(screen.getByText('2 auth checks')).toBeInTheDocument()
    unmount()

    render(<RiskIndicator aggregate={aggregateOf([authFinding('src/a.ts', 'removed', 1)])} />)
    expect(screen.queryByText(/auth check/)).not.toBeInTheDocument()
  })

  it('passes prUrl on, so the file names link to the diff', async () => {
    render(
      <RiskIndicator
        aggregate={aggregateOf([authFinding('src/a.ts', 'removed', 1)])}
        prUrl="https://github.com/o/r/pull/7"
      />,
    )

    const link = await screen.findByRole('link', { hidden: true })
    expect(link.textContent).toBe('src/a.ts')
    expect(link.getAttribute('href')).toMatch(
      /^https:\/\/github\.com\/o\/r\/pull\/7\/files#diff-[0-9a-f]{64}$/,
    )
  })

  it('keeps the filename and message list for findings without markers', () => {
    const plain: Pattern = {
      ruleId: 'R02',
      severity: 'high',
      filename: 'src/a.ts',
      message: 'Authentication/authorization check removed in src/a.ts: "if (!ok"',
      evidence: 'if (!ok) {',
    }
    render(<RiskIndicator aggregate={aggregateOf([plain])} />)
    const details = ruleDetails()

    expect(within(details).getByText(plain.message)).toBeInTheDocument()
    expect(within(details).getByText('src/a.ts')).toBeInTheDocument()
    expect(within(details).queryByText(/check removed$/)).not.toBeInTheDocument()
  })
})
