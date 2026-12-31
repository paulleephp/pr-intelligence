import type { SeverityGroupProps } from '@/types/ui/components'
import { pluralize } from '../_lib/format'
import { SEVERITY_STYLES } from '../_lib/severity'
import { SeverityBadge } from '../severity/SeverityBadge'
import { RuleRow } from './RuleRow'

/** One severity level of Risk indicators: its badge and count, then each of its rules. */
export function SeverityGroup({ level, aggregate, prUrl }: SeverityGroupProps) {
  const { ruleCounts, findings, severityCounts } = aggregate
  const rules = ruleCounts.filter((rule) => rule.severity === level)

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <SeverityBadge severity={level} />
        <span className={`tabular-nums ${SEVERITY_STYLES[level].text}`}>
          {pluralize(severityCounts[level], 'finding')}
        </span>
      </div>
      <ul className="space-y-1.5">
        {rules.map((rule) => (
          <li key={rule.ruleId}>
            <RuleRow
              rule={rule}
              findings={findings.filter((finding) => finding.ruleId === rule.ruleId)}
              prUrl={prUrl}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
