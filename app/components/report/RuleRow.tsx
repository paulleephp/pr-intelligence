import { buildFindingId } from '@/lib/shared/finding-id'
import type { RuleRowProps } from '@/types/ui/components'
import { describeRuleChecks, hasCheckChanges } from '../_lib/auth-checks'
import { COUNT, INSET } from '../_lib/surfaces'
import { CheckFiles } from './CheckFiles'

/** One rule in its severity group: its name and count, opening to its findings. */
export function RuleRow({ rule, findings, prUrl }: RuleRowProps) {
  const checks = describeRuleChecks(rule)

  return (
    <details className={INSET}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2">
        <span className="min-w-0">
          {rule.condition}
          <span className="ml-2 font-mono text-faint text-xs">{rule.ruleId}</span>
          {/* D28: the count is files; the checks are named under the rule. */}
          {checks && <span className="block text-faint text-xs">{checks}</span>}
        </span>
        <span className={`self-start ${COUNT}`}>{rule.count}</span>
      </summary>
      {hasCheckChanges(findings) ? (
        <CheckFiles findings={findings} prUrl={prUrl} />
      ) : (
        <ul className="space-y-2 border-border border-t px-3 py-2">
          {findings.map((finding) => (
            // Unique per finding and line; many findings in one file can share a message.
            <li key={finding.id ?? buildFindingId(finding)} className="text-xs">
              <p className="break-all font-mono">{finding.filename}</p>
              <p className="text-faint">{finding.message}</p>
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}
