import { useCallback, useState } from 'react'
// By its full path: lint reads a relative ./llm as the server's lib/llm (S8-C6).
import { LlmSection } from '@/app/components/llm/LlmSection'
import type { PRReportProps, PRResultsProps } from '@/types/ui/components'
import { getUnscannedChangedFiles } from './_lib/change-summary'
import { buildFileTypeRows } from './_lib/file-types'
import { countFlaggedFiles } from './_lib/severity'
import {
  RESULTS_CELL_BELOW_LG,
  RESULTS_CELL_FROM_LG,
  RESULTS_COLUMN,
  RESULTS_GRID,
} from './_lib/surfaces'
import { MOVING_CARD_ATTR, useShorterColumn } from './_lib/use-shorter-column'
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

// S7.4-T1: Files by type has a copy at the end of each column and only one is shown. Below
// 1024 px the right one, last in the one column (D16); from 1024 px the one in the column
// that is shorter without it. The other is `display: none`, so screen readers and Tab
// follow the screen.
const LEFT_COPY = { left: RESULTS_CELL_FROM_LG, right: 'hidden' } as const
const RIGHT_COPY = { left: RESULTS_CELL_BELOW_LG, right: 'min-w-0' } as const
const MOVING_CARD = { [MOVING_CARD_ATTR]: '' }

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
  // D3: only files with a finding; R04 alone (the whole PR's size) doesn't count.
  const hasFileFindings = countFlaggedFiles(aggregate.fileSeverityCounts) > 0
  // With no changed files the card is empty, and an empty grid cell would add a gap on phones.
  const hasFileTypes = buildFileTypeRows(analysis).length > 0
  const { column, leftRef, rightRef } = useShorterColumn()

  // D22, in the D16 reading order. From 1024 px two columns with no gaps: Project info and
  // Risk indicators on the left; Line changes, then Files by severity if a file has a
  // finding (D3), on the right. Files by type ends the shorter column (S7.4-T1). One column
  // below 1024 px, Files by type last. Blast radius, Files to look at and Changed files take
  // the whole width.
  return (
    <div className="space-y-8">
      <PRSummary report={report} />
      <div className={RESULTS_GRID}>
        <div ref={leftRef} className={RESULTS_COLUMN}>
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
          {hasFileTypes && (
            <div className={LEFT_COPY[column]} {...MOVING_CARD}>
              <FilesByType analysis={analysis} />
            </div>
          )}
        </div>
        <div ref={rightRef} className={RESULTS_COLUMN}>
          <div className="min-w-0">
            <LineChangesCard summary={analysis.prChangeSummary} />
          </div>
          {hasFileFindings && (
            <div className="min-w-0">
              <FilesBySeverity analysis={analysis} />
            </div>
          )}
          {hasFileTypes && (
            <div className={RIGHT_COPY[column]} {...MOVING_CARD}>
              <FilesByType analysis={analysis} />
            </div>
          )}
        </div>
      </div>
      <BlastRadiusSection analysis={analysis} />
      {/* D19: between Blast radius and Changed files, where these files are marked
          Not scanned. */}
      <FilesToLookAt filesToReview={analysis.analysis.filesToReview} />
      <ChangedFilesTable analysis={analysis} />
      {/* S7-T4: below the rule results. Keyed by the PR, so a new report starts afresh. */}
      <LlmSection key={metadata.html_url} report={report} />
    </div>
  )
}
