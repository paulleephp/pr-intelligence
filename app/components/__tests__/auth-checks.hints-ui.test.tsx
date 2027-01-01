/**
 * D28 hints where each rule counts once per file: the Risk findings tile hint, the note under the
 * severity legend, and "N auth checks" under a file's badge in Changed files (from 2). Built with
 * the real engine (fixtures.ts), so findingCount comes from the server's own aggregate. The text
 * helpers: auth-checks.hints.test.ts.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import type { ChangedFileRow } from '@/types/ui/report'
import { NOT_SCANNED_HINT } from '../_lib/file-display'
import { ChangedFilesTable } from '../ChangedFilesTable'
import { PRSummary } from '../PRSummary'
import { FileSeverityCell } from '../severity/FileSeverityCell'
import { buildReport, FILES } from './report-fixtures'

const CHECK = "-  if (!user.hasPermission('admin')) return res.status(403);"

/** A file with `checks` removed auth checks, each on its own line. */
const removedChecks = (filename: string, checks: number): ChangedFile => ({
  filename,
  status: 'modified',
  additions: 0,
  deletions: checks,
  patch: [`@@ -1,${checks} +0,0 @@`, ...Array.from({ length: checks }, () => CHECK)].join('\n'),
})

describe('PRSummary with R02 findingCount', () => {
  it('shows the tile hint, the note and the longer bar label', () => {
    render(
      <PRSummary
        report={buildReport([removedChecks('src/a.ts', 3), removedChecks('src/b.ts', 2)])}
      />,
    )
    const tile = screen.getByText('Risk findings').closest('div') as HTMLElement

    expect(
      within(tile).getByText('This PR removes or changes 5 auth checks in 2 files'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Each rule counts once per file. This PR removes or changes 5 auth checks in 2 files, so they count as 2 High findings.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: '2 findings by severity, each rule counted once per file' }),
    ).toBeInTheDocument()
  })

  it('says "they count as 1 High finding" for checks in one file', () => {
    render(<PRSummary report={buildReport([removedChecks('src/a.ts', 3)])} />)

    expect(screen.getByText(/in 1 file, so they count as 1 High finding\.$/)).toBeInTheDocument()
  })

  it('has no hint or note with one check per file', () => {
    render(<PRSummary report={buildReport([removedChecks('src/a.ts', 1), FILES.high])} />)

    expect(screen.queryByText(/auth check/)).not.toBeInTheDocument()
    expect(screen.queryByText(/once per file/)).not.toBeInTheDocument()
  })
})

describe('Changed files: auth checks under the badge', () => {
  it('shows "N auth checks" for a file with 2 or more, not for one', () => {
    const { analysis } = buildReport([removedChecks('src/a.ts', 3), removedChecks('src/b.ts', 1)])
    render(<ChangedFilesTable analysis={analysis} />)
    const table = screen.getByRole('table')

    expect(within(table).getByText('3 auth checks')).toBeInTheDocument()
    expect(within(table).queryByText('1 auth check')).not.toBeInTheDocument()
  })
})

const row = (overrides: Partial<ChangedFileRow>): ChangedFileRow => ({
  filename: 'a.ts',
  status: 'modified',
  additions: 1,
  deletions: 0,
  type: 'backend',
  severity: 'high',
  unscannedReason: null,
  ...overrides,
})

describe('FileSeverityCell', () => {
  it.each([
    [undefined, null],
    [1, null],
    [2, '2 auth checks'],
    [20, '20 auth checks'],
  ])('with %s auth checks shows %s', (authChecks, text) => {
    render(<FileSeverityCell row={row({ authChecks })} />)

    if (text) expect(screen.getByText(text)).toHaveClass('text-faint')
    else expect(screen.queryByText(/auth check/)).not.toBeInTheDocument()
  })

  it('shows the checks alongside the not-scanned hint', () => {
    render(<FileSeverityCell row={row({ authChecks: 2, unscannedReason: 'no-patch' })} />)

    expect(screen.getByText('2 auth checks')).toBeInTheDocument()
    expect(screen.getByText(NOT_SCANNED_HINT)).toBeInTheDocument()
  })
})
