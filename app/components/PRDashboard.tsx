import type { PRDashboardProps } from '@/types/ui/components'
import type { SeverityCountMap } from '@/types/ui/report'
import { countChangedFiles, getUnscannedChangedFiles } from './_lib/change-summary'
import { describeUnscannedReasons, NOT_SCANNED_LABEL } from './_lib/file-display'
import { pluralize } from './_lib/format'
import { CARD, CARD_TITLE } from './_lib/surfaces'
import { LineChanges } from './report/LineChanges'
import { FileSeverityBars } from './severity/FileSeverityBars'

export function PRDashboard({ analysis }: PRDashboardProps) {
  const summary = analysis.prChangeSummary
  const { fileSeverityCounts, fileSeverity } = analysis.analysis.aggregate
  const flaggedFiles = Object.values(fileSeverityCounts).reduce((sum, n) => sum + n, 0)
  const changedCount = countChangedFiles(summary)
  const unscannedChanged = getUnscannedChangedFiles(analysis)
  const unscannedCount = unscannedChanged.length
  const unscannedUnflagged = unscannedChanged.filter((f) => !fileSeverity[f.filename]).length
  const cleanFiles = Math.max(changedCount - flaggedFiles - unscannedUnflagged, 0)
  const filesBySeverity: SeverityCountMap = { ...fileSeverityCounts, none: cleanFiles }

  return (
    <section className={`grid gap-8 lg:grid-cols-2 ${CARD}`}>
      <div>
        <h2 className={CARD_TITLE}>Files by severity</h2>
        <FileSeverityBars counts={filesBySeverity} />
        {unscannedCount > 0 && (
          <p className="mt-3 text-faint">
            {`${NOT_SCANNED_LABEL}: ${pluralize(unscannedCount, 'file')} (${describeUnscannedReasons(unscannedChanged)})`}
          </p>
        )}
      </div>

      <div>
        <h2 className={CARD_TITLE}>Line changes</h2>
        <LineChanges summary={summary} />
      </div>
    </section>
  )
}
