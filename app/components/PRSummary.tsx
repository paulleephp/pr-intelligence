import type { PRSummaryProps } from '@/types/ui/components'
import { describeChecksHint, describeChecksNote } from './_lib/auth-checks'
import { countChangedFiles } from './_lib/change-summary'
import { PR_STATE_STYLES } from './_lib/file-display'
import { formatShortDate, formatTimestamp } from './_lib/format'
import { SEVERITY_ORDER } from './_lib/severity'
import { CARD, LABEL } from './_lib/surfaces'
import { useHelpPopup } from './_lib/use-help-popup'
import { Avatar } from './Avatar'
import { BlastRadiusHelpButton, BlastRadiusHelpPopup } from './blast-radius/BlastRadiusHelp'
import { LevelBadge } from './blast-radius/LevelBadge'
import { ReviewSizeTile } from './report/ReviewSizeTile'
import { StatTile } from './report/StatTile'
import { SeverityBadge } from './severity/SeverityBadge'
import { SeverityBar } from './severity/SeverityBar'

// D35: five tiles across from 1024 px; 3 + 2 on a six-column grid below it; 2 + 2 + 1 on phones,
// the last tile the whole width.
const TILE_ROW = 'relative mt-6 grid grid-cols-2 gap-4 min-[641px]:grid-cols-6 lg:grid-cols-5'
const TILE_THIRD = 'min-[641px]:max-lg:col-span-2'
const TILE_HALF = 'min-[641px]:max-lg:col-span-3'
const TILE_LAST = `${TILE_HALF} max-[640px]:col-span-2`

export function PRSummary({ report }: PRSummaryProps) {
  const { metadata, analysis } = report
  const { totalLinesAdded, totalLinesRemoved } = analysis.prChangeSummary
  const changedCount = countChangedFiles(analysis.prChangeSummary)
  const { aggregate, blastRadius, reviewSize } = analysis.analysis
  const { severityCounts, totalFindings, overallSeverity, ruleCounts } = aggregate
  const checksHint = describeChecksHint(ruleCounts)
  const checksNote = describeChecksNote(ruleCounts)
  const stateStyle = PR_STATE_STYLES[metadata.state]
  const linesChanged = totalLinesAdded + totalLinesRemoved
  const { repository } = metadata
  const opened = formatShortDate(metadata.createdAt)
  const help = useHelpPopup()

  return (
    <section className={CARD}>
      <div className="flex flex-col gap-4 min-[641px]:flex-row min-[641px]:items-start min-[641px]:justify-between">
        <div className="min-w-0 space-y-2">
          <div>
            {/* D16: the project starts the line, linked to the repository. */}
            <p className="text-faint text-xs">
              <a
                href={repository.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-secondary underline underline-offset-2"
              >
                {repository.fullName}
              </a>{' '}
              · PR #{metadata.number} · <span className={stateStyle.text}>{stateStyle.label}</span>
            </p>
            <h2 className="mt-1 font-semibold text-xl">
              <a
                href={metadata.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-cta"
              >
                {metadata.title}
              </a>
            </h2>
          </div>
          <div className="flex items-center gap-2 text-secondary">
            <Avatar
              src={metadata.user.avatar_url}
              alt={metadata.user.login}
              size={24}
              className="rounded-full"
            />
            <span>
              @{metadata.user.login}
              {opened && (
                <>
                  {' · opened '}
                  <time
                    dateTime={metadata.createdAt}
                    title={formatTimestamp(metadata.createdAt) ?? undefined}
                  >
                    {opened}
                  </time>
                </>
              )}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={LABEL}>Overall risk</span>
          {overallSeverity ? (
            <SeverityBadge severity={overallSeverity} />
          ) : (
            <SeverityBadge severity="none" label="No risks" />
          )}
        </div>
      </div>

      {/* D16, D35: Review size third; Blast radius shows only its level here. */}
      {/* The Blast radius help hangs from the whole tile row (D15). */}
      <div className={TILE_ROW}>
        <StatTile label="Files changed" value={changedCount} className={TILE_THIRD} />
        <StatTile
          label="Lines changed"
          value={linesChanged}
          hint={`+${totalLinesAdded} / −${totalLinesRemoved}`}
          className={TILE_THIRD}
        />
        <ReviewSizeTile reviewSize={reviewSize} className={TILE_THIRD} />
        <StatTile
          label="Risk findings"
          value={totalFindings}
          hint={checksHint}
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

      {totalFindings > 0 && (
        <div className="mt-6">
          <h3 className={`mb-3 font-bold ${LABEL}`}>Severity distribution</h3>
          <SeverityBar
            counts={severityCounts}
            order={SEVERITY_ORDER}
            ariaLabel={`${totalFindings} findings by severity${checksNote ? ', each rule counted once per file' : ''}`}
          />
          {/* D28: why 80 removed checks count as 20 findings. */}
          {checksNote && <p className="mt-3 text-faint">{checksNote}</p>}
        </div>
      )}
    </section>
  )
}
