import { buildFindingId } from '@/lib/diff/util/finding-id'
import type { NoFindingsProps, RiskIndicatorProps } from '@/types/ui/components'
import { describeRuleChecks, hasCheckChanges } from './_lib/auth-checks'
import { describeUnscannedReasons } from './_lib/file-display'
import { pluralize } from './_lib/format'
import { SEVERITY_ORDER, SEVERITY_STYLES } from './_lib/severity'
import { REVIEW_SIZE_RULE_ID } from './_lib/size'
import { CARD, CARD_TITLE, COUNT, INSET } from './_lib/surfaces'
import { CheckFiles } from './report/CheckFiles'
import { ReviewSizeRow } from './report/ReviewSizeRow'
import { SeverityBadge } from './severity/SeverityBadge'

// Neutral colors only: no findings doesn't mean the change is safe (D3).
export function NoFindings({ unscanned }: NoFindingsProps) {
  const verb = unscanned.length === 1 ? "wasn't" : "weren't"

  return (
    <div className={`p-4 text-secondary ${INSET}`}>
      <p className="mb-1 font-semibold text-primary">No risky changes detected</p>
      <p>
        None of the rules matched this PR. The rules only cover known patterns, so this doesn't
        prove the change is safe.
      </p>
      {unscanned.length > 0 && (
        <p className="mt-3 border-border border-t pt-3">
          {`${pluralize(unscanned.length, 'file')} ${verb} scanned (${describeUnscannedReasons(unscanned)}).`}
        </p>
      )}
    </div>
  )
}

export function RiskIndicator({
  aggregate,
  prUrl,
  reviewSize,
  unscanned = [],
}: RiskIndicatorProps) {
  const { ruleCounts, findings, severityCounts } = aggregate
  const levels = SEVERITY_ORDER.filter((level) => severityCounts[level] > 0)

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Risk indicators</h2>

      {levels.length === 0 && <NoFindings unscanned={unscanned} />}

      <div className="space-y-5">
        {levels.map((level) => {
          const rules = ruleCounts.filter((rule) => rule.severity === level)
          return (
            <div key={level} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <SeverityBadge severity={level} />
                <span className={`tabular-nums ${SEVERITY_STYLES[level].text}`}>
                  {pluralize(severityCounts[level], 'finding')}
                </span>
              </div>
              <ul className="space-y-1.5">
                {rules.map((rule) => {
                  // R008 counts the whole PR: no file findings to list (D20).
                  if (rule.ruleId === REVIEW_SIZE_RULE_ID && reviewSize) {
                    return (
                      <li key={rule.ruleId}>
                        <ReviewSizeRow lines={reviewSize.lines} />
                      </li>
                    )
                  }
                  const ruleFindings = findings.filter((f) => f.ruleId === rule.ruleId)
                  const checks = describeRuleChecks(rule)
                  return (
                    <li key={rule.ruleId}>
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
                        {hasCheckChanges(ruleFindings) ? (
                          <CheckFiles findings={ruleFindings} prUrl={prUrl} />
                        ) : (
                          <ul className="space-y-2 border-border border-t px-3 py-2">
                            {ruleFindings.map((finding) => (
                              // Unique per finding and line; many findings in one file can share a message.
                              <li key={finding.id ?? buildFindingId(finding)} className="text-xs">
                                <p className="break-all font-mono">{finding.filename}</p>
                                <p className="text-faint">{finding.message}</p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </details>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}
