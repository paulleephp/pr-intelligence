/**
 * app/components/FilesBySeverity.tsx: the Files by severity card, with the Not scanned note under
 * it (S7-T9 split it and LineChangesCard out of PRDashboard).
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FilesBySeverity } from '../FilesBySeverity'
import { buildAnalysis, FILES, mixedReport, UNSCANNED } from './report-fixtures'

const severityRow = (label: string) => screen.getByText(label).closest('li')

describe('FilesBySeverity', () => {
  describe('counts', () => {
    it('counts files per severity, with unflagged files under None', () => {
      render(<FilesBySeverity analysis={mixedReport().analysis} />)

      expect(severityRow('Critical')).toHaveTextContent(/1$/)
      expect(severityRow('High')).toHaveTextContent(/1$/)
      expect(severityRow('Medium')).toHaveTextContent(/1$/)
      expect(severityRow('Low')).toHaveTextContent(/1$/)
      expect(severityRow('None')).toHaveTextContent(/1$/)
    })

    it('lists levels from critical to none', () => {
      render(<FilesBySeverity analysis={mixedReport().analysis} />)
      const labels = screen.getAllByRole('listitem').map((li) => li.firstChild?.textContent)

      expect(labels).toEqual(['Critical', 'High', 'Medium', 'Low', 'None'])
    })

    it('counts a file once, at its highest severity, even with several findings', () => {
      // One file with a critical (R03) and a high (R06) finding.
      const multi = { ...FILES.critical, patch: `${FILES.critical.patch}\n+const d = md5(x);` }
      render(<FilesBySeverity analysis={buildAnalysis([multi])} />)

      expect(severityRow('Critical')).toHaveTextContent(/1$/)
      expect(severityRow('High')).toHaveTextContent(/0$/)
      expect(severityRow('None')).toHaveTextContent(/0$/)
    })
  })

  // PRResults shows this card only for a PR with findings (D3), so every case has one. The note
  // itself: NotScannedNote.test.tsx.
  describe('unscanned files', () => {
    it('lists unscanned files separately and leaves them out of None', () => {
      render(
        <FilesBySeverity
          analysis={buildAnalysis([UNSCANNED.binary, UNSCANNED.noPatch, FILES.clean, FILES.low])}
        />,
      )

      expect(severityRow('None')).toHaveTextContent(/1$/)
      expect(screen.getByText(/Not scanned: 2 files/)).toBeInTheDocument()
    })

    it('uses the singular for one unscanned file', () => {
      render(<FilesBySeverity analysis={buildAnalysis([UNSCANNED.binary, FILES.low])} />)

      expect(screen.getByText(/Not scanned: 1 file \(/)).toBeInTheDocument()
      expect(severityRow('None')).toHaveTextContent(/0$/)
    })

    it("shows no 'Not scanned' note when every file was scanned", () => {
      render(<FilesBySeverity analysis={mixedReport().analysis} />)

      expect(screen.queryByText(/Not scanned/)).not.toBeInTheDocument()
    })

    // Regression: the flagged unscanned file used to be subtracted twice (None = 2 - 1 - 1 = 0).
    it('counts a clean file under None when an unscanned file also has a path finding', () => {
      render(<FilesBySeverity analysis={buildAnalysis([UNSCANNED.deletedSecurity, FILES.clean])} />)

      expect(severityRow('Low')).toHaveTextContent(/1$/)
      expect(severityRow('None')).toHaveTextContent(/1$/)
    })

    // Regression: GitHub sends no patch for an unchanged file, so it was counted under "Not scanned".
    it("leaves unchanged files out of the 'Not scanned' note and out of None", () => {
      render(
        <FilesBySeverity
          analysis={buildAnalysis([UNSCANNED.binary, UNSCANNED.unchanged, FILES.clean, FILES.low])}
        />,
      )

      expect(screen.getByText(/Not scanned: 1 file \(/)).toBeInTheDocument()
      expect(severityRow('None')).toHaveTextContent(/1$/) // docs/example.ts only
    })

    it("shows no 'Not scanned' note when the only patchless file is unchanged", () => {
      render(<FilesBySeverity analysis={buildAnalysis([FILES.high, UNSCANNED.unchanged])} />)

      expect(screen.queryByText(/Not scanned/)).not.toBeInTheDocument()
      expect(severityRow('High')).toHaveTextContent(/1$/)
      expect(severityRow('None')).toHaveTextContent(/0$/)
    })

    it('adds up to the number of changed files with flagged, unflagged-unscanned and clean files', () => {
      render(
        <FilesBySeverity
          analysis={buildAnalysis([
            UNSCANNED.deletedSecurity,
            UNSCANNED.binary,
            FILES.clean,
            FILES.low,
          ])}
        />,
      )

      expect(severityRow('Low')).toHaveTextContent(/2$/) // the removed security file and FILES.low
      expect(severityRow('None')).toHaveTextContent(/1$/) // docs/example.ts only; the binary is under "Not scanned"
      expect(screen.getByText(/Not scanned: 2 files/)).toBeInTheDocument()
    })
  })
})
