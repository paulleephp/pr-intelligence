import type { OverallRiskProps } from '@/types/ui/summary'
import { LABEL } from '../_lib/surfaces'
import { SeverityBadge } from '../severity/SeverityBadge'

/** "Overall risk": the highest severity found, or "No risks". */
export function OverallRisk({ severity }: OverallRiskProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className={LABEL}>Overall risk</span>
      {severity ? (
        <SeverityBadge severity={severity} />
      ) : (
        <SeverityBadge severity="none" label="No risks" />
      )}
    </div>
  )
}
