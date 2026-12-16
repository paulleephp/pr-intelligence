import type { BlastRadiusCardProps } from '@/types/ui/components'
import {
  describeFileCount,
  describeSpread,
  describeTests,
  EXCLUDED_FILES_HINT,
  isTestWarning,
  WARNING_TEXT_STYLE,
} from './_lib/blast-radius'
import { describeLargestFileLines, NO_LARGEST_FILE_LABEL } from './_lib/size'
import { INSET, LABEL } from './_lib/surfaces'
import { LevelBadge } from './blast-radius/LevelBadge'
import { MetricRow } from './blast-radius/MetricRow'
import { ModuleList } from './blast-radius/ModuleList'
import { WarningIcon } from './icons'

export function BlastRadiusCard({ blastRadius }: BlastRadiusCardProps) {
  const { level, fileCount, spread, largestFile, tests } = blastRadius
  const testWarning = isTestWarning(tests)
  const testTone = testWarning ? WARNING_TEXT_STYLE : 'text-primary'
  const excludedHint = fileCount.excluded > 0 ? EXCLUDED_FILES_HINT : undefined

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className={`font-bold ${LABEL}`}>Blast radius</h3>
        <LevelBadge level={level} />
      </div>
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
        <MetricRow label="Largest file" level={largestFile?.level}>
          {largestFile ? (
            <>
              <p className="font-mono [overflow-wrap:anywhere]">{largestFile.filename}</p>
              <p className="mt-0.5 text-faint text-xs">
                {describeLargestFileLines(largestFile.lines)}
              </p>
            </>
          ) : (
            <p>{NO_LARGEST_FILE_LABEL}</p>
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
