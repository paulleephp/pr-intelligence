import type { SeverityDistributionProps } from '@/types/ui/summary'
import { describeChecksNote } from '../_lib/auth-checks'
import { SEVERITY_ORDER } from '../_lib/severity'
import { LABEL } from '../_lib/surfaces'
import { SeverityBar } from '../severity/SeverityBar'

/** The findings by severity, as one bar; nothing when there are none. */
export function SeverityDistribution({ aggregate }: SeverityDistributionProps) {
  const { severityCounts, totalFindings, ruleCounts } = aggregate
  if (totalFindings === 0) return null

  const checksNote = describeChecksNote(ruleCounts)
  const countedOnce = checksNote ? ', each rule counted once per file' : ''

  return (
    <div className="mt-6">
      <h3 className={`mb-3 font-bold ${LABEL}`}>Severity distribution</h3>
      <SeverityBar
        counts={severityCounts}
        order={SEVERITY_ORDER}
        ariaLabel={`${totalFindings} findings by severity${countedOnce}`}
      />
      {/* D28: why 80 removed checks count as 20 findings. */}
      {checksNote && <p className="mt-3 text-faint">{checksNote}</p>}
    </div>
  )
}
