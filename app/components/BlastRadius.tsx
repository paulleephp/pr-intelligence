import type { BlastRadiusDetailsProps, BlastRadiusSectionProps } from '@/types/ui/components'
import {
  describeFileCount,
  describeSpread,
  describeTests,
  EXCLUDED_FILES_HINT,
  isTestWarning,
  WARNING_TEXT_STYLE,
} from './_lib/blast-radius'
import { cn } from './_lib/cn'
import { describeLargestFileLines, NO_COUNTED_LINES_LABEL } from './_lib/size'
import { CARD, CARD_TITLE, INSET, LABEL } from './_lib/surfaces'
import { useHelpPopup } from './_lib/use-help-popup'
import { AffectedAreas } from './AffectedAreas'
import { BlastRadiusHelpButton, BlastRadiusHelpPopup } from './blast-radius/BlastRadiusHelp'
import { LevelBadge } from './blast-radius/LevelBadge'
import { MetricRow } from './blast-radius/MetricRow'
import { ModuleList } from './blast-radius/ModuleList'
import { WarningIcon } from './icons'
import { BreakablePath } from './report/BreakablePath'

// D16: one section for how far the PR reaches: the details beside Affected areas from
// 1024 px (a third and two thirds), one above the other below.
export function BlastRadiusSection({ analysis }: BlastRadiusSectionProps) {
  const { blastRadius } = analysis.analysis
  const help = useHelpPopup()

  return (
    <section className={CARD}>
      <div className="relative mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <h2 className={cn(CARD_TITLE, 'mb-0')}>Blast radius</h2>
          <BlastRadiusHelpButton help={help} />
        </div>
        <LevelBadge level={blastRadius.level} />
        <BlastRadiusHelpPopup help={help} />
      </div>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <BlastRadiusDetails blastRadius={blastRadius} />
        <AffectedAreas analysis={analysis} />
      </div>
    </section>
  )
}

export function BlastRadiusDetails({ blastRadius }: BlastRadiusDetailsProps) {
  const { fileCount, spread, largestFile, tests } = blastRadius
  const testWarning = isTestWarning(tests)
  const testTone = testWarning ? WARNING_TEXT_STYLE : 'text-primary'
  const excludedHint = fileCount.excluded > 0 ? EXCLUDED_FILES_HINT : undefined

  // D23: a "Summary" sub-heading, styled like "Affected areas" beside it.
  return (
    <div className="min-w-0">
      <h3 className={`mb-3 ${LABEL}`}>Summary</h3>
      <dl className={`divide-y divide-border ${INSET}`}>
        <MetricRow label="Files" level={fileCount.level}>
          <span title={excludedHint}>{describeFileCount(fileCount)}</span>
        </MetricRow>
        <MetricRow label="Modules" level={spread.level}>
          <div className="space-y-2">
            <p>{describeSpread(spread.modules)}</p>
            <ModuleList modules={spread.modules} />
          </div>
        </MetricRow>
        {/* D20: the JS/TS file with the most counted lines; no level with none to count. */}
        <MetricRow label="Largest file" level={largestFile?.level} wide>
          {largestFile ? (
            <>
              <p className="font-mono [overflow-wrap:anywhere]">
                <BreakablePath filename={largestFile.filename} />
              </p>
              <p className="mt-0.5 text-faint text-xs">
                {describeLargestFileLines(largestFile.lines)}
              </p>
            </>
          ) : (
            <p>{NO_COUNTED_LINES_LABEL}</p>
          )}
        </MetricRow>
        <MetricRow label="Tests">
          <p className={`flex items-start gap-1.5 ${testTone}`}>
            {testWarning && <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{describeTests(tests)}</span>
          </p>
        </MetricRow>
      </dl>
    </div>
  )
}
