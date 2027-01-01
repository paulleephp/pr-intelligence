import type { SummaryTilesProps } from '@/types/ui/summary'
import { describeChecksHint } from '../_lib/auth-checks'
import { countChangedFiles } from '../_lib/change-summary'
import { useHelpPopup } from '../_lib/use-help-popup'
import { BlastRadiusHelpButton, BlastRadiusHelpPopup } from '../blast-radius/BlastRadiusHelp'
import { LevelBadge } from '../blast-radius/LevelBadge'
import { ReviewSizeTile } from '../report/ReviewSizeTile'
import { StatTile } from '../report/StatTile'

// D35: five tiles across from 1024 px; 3 + 2 on a six-column grid below it; 2 + 2 + 1 on phones,
// the last tile the whole width.
const TILE_ROW = 'relative mt-6 grid grid-cols-2 gap-4 min-[641px]:grid-cols-6 lg:grid-cols-5'
const TILE_THIRD = 'min-[641px]:max-lg:col-span-2'
const TILE_HALF = 'min-[641px]:max-lg:col-span-3'
const TILE_LAST = `${TILE_HALF} max-[640px]:col-span-2`

/**
 * D16, D35: Review size third; Blast radius shows only its level here. The Blast radius help
 * hangs from the whole tile row (D15).
 */
export function SummaryTiles({ analysis }: SummaryTilesProps) {
  const { prChangeSummary } = analysis
  const { totalLinesAdded, totalLinesRemoved } = prChangeSummary
  const { aggregate, blastRadius, reviewSize } = analysis.analysis
  const help = useHelpPopup()

  return (
    <div className={TILE_ROW}>
      <StatTile
        label="Files changed"
        value={countChangedFiles(prChangeSummary)}
        className={TILE_THIRD}
      />
      <StatTile
        label="Lines changed"
        value={totalLinesAdded + totalLinesRemoved}
        hint={`+${totalLinesAdded} / −${totalLinesRemoved}`}
        className={TILE_THIRD}
      />
      <ReviewSizeTile reviewSize={reviewSize} className={TILE_THIRD} />
      <StatTile
        label="Risk findings"
        value={aggregate.totalFindings}
        hint={describeChecksHint(aggregate.ruleCounts)}
        className={TILE_HALF}
      />
      <StatTile
        className={TILE_LAST}
        label={
          <span className="flex items-center gap-1">
            Blast radius
            <BlastRadiusHelpButton help={help} />
          </span>
        }
        value={<LevelBadge level={blastRadius.level} />}
      />
      <BlastRadiusHelpPopup help={help} />
    </div>
  )
}
