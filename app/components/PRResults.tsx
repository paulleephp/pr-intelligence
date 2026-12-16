import { useCallback, useState } from 'react'
import type { PRReportProps, PRResultsProps } from '@/types/ui/components'
import { getUnscannedChangedFiles } from './_lib/change-summary'
import { AffectedAreas } from './AffectedAreas'
import { ChangedFilesTable } from './ChangedFilesTable'
import { FilesByType } from './FilesByType'
import { FilesToLookAt } from './FilesToLookAt'
import { LoadingLayer } from './loading/LoadingLayer'
import { PRDashboard } from './PRDashboard'
import { PRSummary } from './PRSummary'
import { RiskIndicator } from './RiskIndicator'

export function PRResults({ report, loading }: PRResultsProps) {
  const [wasLoading, setWasLoading] = useState(loading)
  const [fading, setFading] = useState(false)
  const endFade = useCallback(() => setFading(false), [])

  // Set during render, so the layer is never missing for a frame. After an error there is
  // no report to fade into, and the layer goes at once.
  if (loading !== wasLoading) {
    setWasLoading(loading)
    setFading(!loading && report !== null)
  }

  const visibleReport = loading ? null : report

  if (!loading && !visibleReport) {
    return null
  }

  return (
    <div className="relative mt-12">
      {(loading || fading) && <LoadingLayer done={!loading} onGone={endFade} />}
      {visibleReport && <PRReportSections report={visibleReport} />}
    </div>
  )
}

function PRReportSections({ report }: PRReportProps) {
  const { analysis } = report
  const { aggregate } = analysis.analysis
  const unscanned = getUnscannedChangedFiles(analysis)

  return (
    <div className="space-y-8">
      <PRSummary report={report} />
      {/* With no findings, PRSummary shows the line changes instead (D3). */}
      {aggregate.totalFindings > 0 && <PRDashboard analysis={analysis} />}
      <AffectedAreas analysis={analysis} />
      {/* From 1024 px, Risk indicators and Files by type side by side, with Changed files
          below at full width, so the file list stays readable (user, #115). Below 1024 px,
          one column in the same order (D11). */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <RiskIndicator
            aggregate={aggregate}
            reviewSize={analysis.analysis.reviewSize}
            unscanned={unscanned}
          />
        </div>
        {/* No wrapper: with no changed files the card is null, and an empty grid cell
            would add a gap on phones. Its rows are short, so it never overflows. */}
        <FilesByType analysis={analysis} />
      </div>
      {/* D19: just above Changed files, where these files are marked Not scanned. */}
      <FilesToLookAt filesToReview={analysis.analysis.filesToReview} />
      <ChangedFilesTable analysis={analysis} />
    </div>
  )
}
