import type { FilesBySeverityProps } from '@/types/ui/components'
import type { SeverityCountMap } from '@/types/ui/report'
import { countChangedFiles, getUnscannedChangedFiles } from './_lib/change-summary'
import { countFlaggedFiles } from './_lib/severity'
import { CARD, CARD_TITLE } from './_lib/surfaces'
import { FileSeverityBars } from './severity/FileSeverityBars'
import { NotScannedNote } from './severity/NotScannedNote'

export function FilesBySeverity({ analysis }: FilesBySeverityProps) {
  const { fileSeverityCounts, fileSeverity } = analysis.analysis.aggregate
  const flaggedFiles = countFlaggedFiles(fileSeverityCounts)
  const changedCount = countChangedFiles(analysis.prChangeSummary)
  const unscannedChanged = getUnscannedChangedFiles(analysis)
  const unscannedUnflagged = unscannedChanged.filter((f) => !fileSeverity[f.filename]).length
  const cleanFiles = Math.max(changedCount - flaggedFiles - unscannedUnflagged, 0)
  const filesBySeverity: SeverityCountMap = { ...fileSeverityCounts, none: cleanFiles }

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Files by severity</h2>
      <FileSeverityBars counts={filesBySeverity} />
      <NotScannedNote files={unscannedChanged} />
    </section>
  )
}
