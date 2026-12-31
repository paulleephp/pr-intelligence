import type { NoFindingsProps, RiskIndicatorProps } from '@/types/ui/components'
import { describeUnscannedReasons } from './_lib/file-display'
import { pluralize } from './_lib/format'
import { SEVERITY_ORDER } from './_lib/severity'
import { CARD, CARD_TITLE, INSET } from './_lib/surfaces'
import { SeverityGroup } from './report/SeverityGroup'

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

export function RiskIndicator({ aggregate, prUrl, unscanned = [] }: RiskIndicatorProps) {
  const levels = SEVERITY_ORDER.filter((level) => aggregate.severityCounts[level] > 0)

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Risk indicators</h2>

      {levels.length === 0 && <NoFindings unscanned={unscanned} />}

      <div className="space-y-5">
        {levels.map((level) => (
          <SeverityGroup key={level} level={level} aggregate={aggregate} prUrl={prUrl} />
        ))}
      </div>
    </section>
  )
}
