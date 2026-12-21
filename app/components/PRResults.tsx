import { useCallback, useState } from 'react'
import type { PRReportProps, PRResultsProps } from '@/types/ui/components'
import { getUnscannedChangedFiles } from './_lib/change-summary'
import { RESULTS_COLUMN, RESULTS_GRID } from './_lib/surfaces'
import { BlastRadiusSection } from './BlastRadius'
import { ChangedFilesTable } from './ChangedFilesTable'
import { FilesBySeverity } from './FilesBySeverity'
import { FilesByType } from './FilesByType'
import { FilesToLookAt } from './FilesToLookAt'
import { LineChangesCard } from './LineChangesCard'
import { LoadingLayer } from './loading/LoadingLayer'
import { PRSummary } from './PRSummary'
import { ProjectInfo } from './ProjectInfo'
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
  const { analysis, metadata } = report
  const { aggregate } = analysis.analysis
  const unscanned = getUnscannedChangedFiles(analysis)
  const hasFindings = aggregate.totalFindings > 0

  // D22, in the D16 reading order. From 1024 px two columns with no gaps: Project info and
  // Risk indicators on the left; Line changes, Files by severity and Files by type on the
  // right (no Files by severity with no findings, D3). One column below 1024 px, in the same
  // order. Blast radius, Files to look at and Changed files take the whole width.
  return (
    <div className="space-y-8">
      <PRSummary report={report} />
      <div className={RESULTS_GRID}>
        <div className={RESULTS_COLUMN}>
          <div className="min-w-0">
            <ProjectInfo repository={metadata.repository} />
          </div>
          <div className="min-w-0">
            <RiskIndicator
              aggregate={aggregate}
              reviewSize={analysis.analysis.reviewSize}
              unscanned={unscanned}
            />
          </div>
        </div>
        <div className={RESULTS_COLUMN}>
          <div className="min-w-0">
            <LineChangesCard summary={analysis.prChangeSummary} />
          </div>
          {hasFindings && (
            <div className="min-w-0">
              <FilesBySeverity analysis={analysis} />
            </div>
          )}
          {/* No wrapper: with no changed files the card is null, and an empty grid cell
              would add a gap on phones. Its rows are short, so it never overflows. */}
          <FilesByType analysis={analysis} />
        </div>
      </div>
      <BlastRadiusSection analysis={analysis} />
      {/* D19: between Blast radius and Changed files, where these files are marked
          Not scanned. */}
      <FilesToLookAt filesToReview={analysis.analysis.filesToReview} />
      <ChangedFilesTable analysis={analysis} />
    </div>
  )
}
