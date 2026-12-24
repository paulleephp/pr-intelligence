import { useCallback, useState } from 'react'
import type { PRReportProps, PRResultsProps } from '@/types/ui/components'
import { getUnscannedChangedFiles } from './_lib/change-summary'
import { countFlaggedFiles } from './_lib/severity'
import {
  RESULTS_CELL_BELOW_LG,
  RESULTS_CELL_FROM_LG,
  RESULTS_COLUMN,
  RESULTS_GRID,
} from './_lib/surfaces'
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
  // D3: only files with a finding; R008 alone (the whole PR's size) doesn't count.
  const hasFileFindings = countFlaggedFiles(aggregate.fileSeverityCounts) > 0

  // D22, in the D16 reading order. From 1024 px two columns with no gaps: Project info and
  // Risk indicators on the left; Line changes, then Files by severity if a file has a
  // finding (D3), on the right. S7.2-T8 balances them: Files by type goes under Risk
  // indicators when Files by severity is shown, and under Line changes when it isn't. One
  // column below 1024 px, Files by type last. Blast radius, Files to look at and Changed
  // files take the whole width.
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
              prUrl={metadata.html_url}
              reviewSize={analysis.analysis.reviewSize}
              unscanned={unscanned}
            />
          </div>
          {hasFileFindings && (
            <div className={RESULTS_CELL_FROM_LG}>
              <FilesByType analysis={analysis} />
            </div>
          )}
        </div>
        <div className={RESULTS_COLUMN}>
          <div className="min-w-0">
            <LineChangesCard summary={analysis.prChangeSummary} />
          </div>
          {hasFileFindings ? (
            <>
              <div className="min-w-0">
                <FilesBySeverity analysis={analysis} />
              </div>
              {/* A file with a finding is a changed file, so this card is never empty. */}
              <div className={RESULTS_CELL_BELOW_LG}>
                <FilesByType analysis={analysis} />
              </div>
            </>
          ) : (
            // No wrapper: with no changed files the card is null, and an empty grid cell
            // would add a gap on phones. Its rows are short, so it never overflows.
            <FilesByType analysis={analysis} />
          )}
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
