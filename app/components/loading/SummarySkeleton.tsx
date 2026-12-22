import { CARD, LABEL } from '../_lib/surfaces'
import { BlastRadiusHelpPlaceholder } from '../blast-radius/BlastRadiusHelp'
import { StatTile } from '../report/StatTile'
import { Sk, SkBadge, SkSeverity } from './Sk'

const LEGEND_ITEMS = ['critical', 'high', 'medium', 'low']

// PRSummary with blocks for the data. A label is real text only if it's in the same place
// in every result; a PR with no findings has no severity distribution (D3, D4).
export function SummarySkeleton() {
  return (
    <section className={CARD}>
      <div className="flex flex-col gap-4 min-[641px]:flex-row min-[641px]:items-start min-[641px]:justify-between">
        <div className="min-w-0 space-y-2">
          <div>
            <p className="text-xs">
              <Sk w="24ch" />
            </p>
            <p className="mt-1 text-xl">
              <Sk w="min(26ch, 60vw)" />
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-border" />
            <Sk w="24ch" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={LABEL}>
            <Sk w="12ch" />
          </span>
          <SkSeverity />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 min-[641px]:grid-cols-4">
        <StatTile label="Files changed" value={<Sk w="2ch" />} />
        <StatTile label="Lines changed" value={<Sk w="3ch" />} hint={<Sk w="11ch" />} />
        <StatTile label="Risk findings" value={<Sk w="2ch" />} />
        <StatTile
          label={
            <span className="flex items-center gap-1">
              Blast radius
              <BlastRadiusHelpPlaceholder />
            </span>
          }
          value={<SkBadge w="6ch" />}
        />
      </div>

      <div className="mt-6">
        <p className={`mb-3 ${LABEL}`}>
          <Sk w="20ch" />
        </p>
        <div className="h-2.5 rounded-[1px] bg-page" />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {LEGEND_ITEMS.map((item) => (
            <Sk key={item} w="9ch" />
          ))}
        </div>
      </div>
    </section>
  )
}
