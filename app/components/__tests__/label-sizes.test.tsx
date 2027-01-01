/**
 * Labels of equal size (S6-T16, D11): every status label shares one size, set in statusClass
 * (80 x 20 px), and every severity label shares another, set in SEVERITY_LABEL (92 x 22 px),
 * "No risks" and "Not scanned" included, wherever they appear. jsdom ignores CSS, so this checks
 * that each label carries the shared classes; the sizes themselves are a manual check.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { STATUS_STYLES, statusClass } from '../_lib/file-display'
import { SEVERITY_LABEL } from '../_lib/severity'
import { AffectedAreas } from '../AffectedAreas'
import { ChangedFilesTable } from '../ChangedFilesTable'
import { PRResultsSkeleton } from '../PRResultsSkeleton'
import { PRSummary } from '../PRSummary'
import { RiskIndicator } from '../RiskIndicator'
import { buildAnalysis, cleanReport, FILES, mixedReport, UNSCANNED } from './report-fixtures'

const STATUS_SIZE = ['inline-block', 'min-w-20', 'border', 'px-2', 'text-center', 'text-xs']
const SEVERITY_SIZE = SEVERITY_LABEL.split(' ')
/** The labels' boxes: status labels are rounded, severity labels round. */
const statusLabels = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.rounded')]
const severityLabels = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('.rounded-full.border'),
]

describe('statusClass', () => {
  it('gives every status, known or not, the same size and only changes the color', () => {
    const statuses = [...Object.keys(STATUS_STYLES), 'unknown']
    const sizeOf = (status: string) =>
      statusClass(status)
        .replace(STATUS_STYLES[status] ?? STATUS_STYLES.changed, '')
        .trim()

    for (const status of statuses) {
      expect(statusClass(status).split(' ')).toEqual(expect.arrayContaining(STATUS_SIZE))
      expect(sizeOf(status)).toBe(sizeOf('added'))
    }
  })
})

describe('status labels use statusClass everywhere', () => {
  it('in the table and the phone list', () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />)
    const labels = [
      ...within(screen.getByRole('table')).getAllByText('modified'),
      ...within(screen.getByRole('list', { name: 'Changed files' })).getAllByText('modified'),
    ]

    expect(labels).toHaveLength(8)
    for (const label of labels) {
      expect(label.className).toBe(statusClass('modified'))
    }
    expect(within(screen.getByRole('table')).getByText('added').className).toBe(
      statusClass('added'),
    )
  })

  it('in Affected areas', () => {
    render(<AffectedAreas analysis={mixedReport().analysis} />)

    for (const label of screen.getAllByText('modified')) {
      expect(label).toHaveClass(...statusClass('modified').split(' '))
    }
  })

  it('in the skeleton', () => {
    const { container } = render(<PRResultsSkeleton />)
    const labels = statusLabels(container).filter((el) => el.classList.contains('min-w-20'))

    expect(labels.length).toBeGreaterThan(0)
    for (const label of labels) {
      expect(label.className).toBe(statusClass('changed'))
    }
  })
})

describe('severity labels use SEVERITY_LABEL everywhere', () => {
  it('for each severity in the table and the phone list', () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />)

    for (const name of ['Critical', 'High', 'Medium', 'Low', 'None']) {
      for (const label of screen.getAllByText(name)) {
        expect(label).toHaveClass(...SEVERITY_SIZE)
      }
    }
  })

  it("for 'Not scanned'", () => {
    render(<ChangedFilesTable analysis={buildAnalysis([UNSCANNED.binary, FILES.clean])} />)
    const labels = screen.getAllByText('Not scanned')

    expect(labels).toHaveLength(2)
    for (const label of labels) {
      expect(label).toHaveClass(...SEVERITY_SIZE)
    }
  })

  it("for 'No risks' in the summary of a PR with no findings", () => {
    render(<PRSummary report={cleanReport()} />)

    expect(screen.getByText('No risks')).toHaveClass(...SEVERITY_SIZE)
  })

  it('in Affected areas', () => {
    const { container } = render(<AffectedAreas analysis={mixedReport().analysis} />)
    const labels = severityLabels(container).filter((el) => el.classList.contains('font-medium'))

    expect(labels.length).toBeGreaterThan(0)
    for (const label of labels) {
      expect(label).toHaveClass(...SEVERITY_SIZE)
    }
  })

  it('in the skeleton', () => {
    const { container } = render(<PRResultsSkeleton />)
    // Every round label except the five blast-radius levels (SkBadge, no font-medium), which
    // aren't severities: the summary tile, the section's level, and Files, Modules and Largest
    // file (D16). A severity skeleton that went back to SkBadge would make that 6.
    const all = severityLabels(container)
    const levels = all.filter((el) => !el.classList.contains('font-medium'))
    const labels = all.filter((el) => el.classList.contains('font-medium'))

    expect(levels).toHaveLength(5)

    // 10: summary 1, Risk indicators 3 (RULE_GROUPS), table 3 and phone list 3 (PATHS).
    expect(labels).toHaveLength(10)
    for (const label of labels) {
      expect(label).toHaveClass(...SEVERITY_SIZE)
    }
  })

  it('in Risk indicators', () => {
    const { container } = render(
      <RiskIndicator aggregate={mixedReport().analysis.analysis.aggregate} />,
    )
    const labels = severityLabels(container)

    expect(labels.map((label) => label.textContent)).toEqual(['Critical', 'High', 'Medium', 'Low'])
    for (const label of labels) {
      expect(label).toHaveClass(...SEVERITY_SIZE)
    }
  })
})
