import type { SampleCardProps } from '@/types/ui/components'
import type { SampleWithFindings } from '@/types/ui/report'
import { SEVERITY_ORDER } from '../_lib/severity'
import { LABEL } from '../_lib/surfaces'
import { NoFindings } from '../RiskIndicator'
import { StatTile } from '../report/StatTile'
import { FileSeverityBars } from '../severity/FileSeverityBars'
import { NotScannedNote } from '../severity/NotScannedNote'
import { SeverityBadge } from '../severity/SeverityBadge'
import { SeverityBar } from '../severity/SeverityBar'

const CHART_TITLE = `mb-3 font-bold ${LABEL}`

function Charts({ sample }: { sample: SampleWithFindings }) {
  const total = SEVERITY_ORDER.reduce((sum, level) => sum + (sample.severityCounts[level] ?? 0), 0)

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <div className="min-w-0">
        <h4 className={CHART_TITLE}>Severity distribution</h4>
        <SeverityBar
          counts={sample.severityCounts}
          order={SEVERITY_ORDER}
          ariaLabel={`${total} findings by severity`}
          legendGap="gap-x-3.5"
        />
      </div>
      <div className="min-w-0">
        <h4 className={CHART_TITLE}>Files by severity</h4>
        <FileSeverityBars counts={sample.filesBySeverity} />
        <NotScannedNote files={sample.unscanned} />
      </div>
    </div>
  )
}

/** One sample: the top of the results page with made-up data (D9). Nothing is clickable. */
export function SampleCard({ sample }: SampleCardProps) {
  return (
    <>
      <div className="flex flex-col gap-4 min-[641px]:flex-row min-[641px]:items-start min-[641px]:justify-between">
        <div className="min-w-0">
          <p className="text-faint text-xs">Sample PR</p>
          <h3 className="mt-1 font-semibold text-xl">{sample.title}</h3>
        </div>
        {/* Right-aligned on phones too, where the head is a column (user, #121). */}
        <div className="flex shrink-0 items-center gap-2 self-end min-[641px]:self-start">
          <span className={LABEL}>Overall risk</span>
          {sample.kind === 'findings' ? (
            <SeverityBadge severity={sample.overallSeverity} />
          ) : (
            <SeverityBadge severity="none" label="No risks" />
          )}
        </div>
      </div>

      {sample.kind === 'findings' ? (
        <Charts sample={sample} />
      ) : (
        <>
          {/* No "+4 / −3" line, and one line per tile on phones, so all three cards are
              equally tall (D9). */}
          <div className="mt-6 grid grid-cols-1 gap-2 min-[641px]:grid-cols-3 min-[641px]:gap-4">
            <StatTile label="Files changed" value={sample.filesChanged} inline />
            <StatTile label="Lines changed" value={sample.linesChanged} inline />
            <StatTile label="Risk findings" value={0} inline />
          </div>
          <div className="mt-6">
            <NoFindings unscanned={[]} />
          </div>
        </>
      )}
    </>
  )
}
