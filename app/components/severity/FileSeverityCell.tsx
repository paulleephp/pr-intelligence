import type { FileSeverityCellProps } from '@/types/ui/components'
import {
  NOT_SCANNED_BADGE,
  NOT_SCANNED_HINT,
  NOT_SCANNED_LABEL,
  UNSCANNED_REASON_LABELS,
} from '../_lib/file-display'
import { pluralize } from '../_lib/format'
import { SEVERITY_LABEL } from '../_lib/severity'
import { SeverityBadge } from './SeverityBadge'

const SUB_HINT = 'text-[11px] text-faint'

// D28: a file's R002 checks under its badge, from 2 ("20 auth checks").
const MIN_CHECKS_HINT = 2

export function FileSeverityCell({ row }: FileSeverityCellProps) {
  const { severity, unscannedReason, authChecks = 0 } = row
  const reason = unscannedReason ? UNSCANNED_REASON_LABELS[unscannedReason] : null
  const checks = authChecks >= MIN_CHECKS_HINT ? pluralize(authChecks, 'auth check') : null

  if (reason && severity === 'none') {
    return (
      <span title={reason} className={`${SEVERITY_LABEL} ${NOT_SCANNED_BADGE}`}>
        {NOT_SCANNED_LABEL}
      </span>
    )
  }

  if (!reason && !checks) return <SeverityBadge severity={severity} />

  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <SeverityBadge severity={severity} />
      {checks && <span className={SUB_HINT}>{checks}</span>}
      {reason && (
        <span title={reason} className={SUB_HINT}>
          {NOT_SCANNED_HINT}
        </span>
      )}
    </span>
  )
}
