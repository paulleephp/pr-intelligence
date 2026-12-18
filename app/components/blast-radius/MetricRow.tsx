import type { MetricRowProps } from '@/types/ui/components'
import { cn } from '../_lib/cn'
import { LABEL, METRIC_ROW } from '../_lib/surfaces'
import { LevelBadge } from './LevelBadge'

// wide: from 1024 to 1279 px, where the details are a narrow third, the value moves to its
// own full-width line under the label and badge. The dd spans the row under the dt, so the
// badge stays at the end of the label's line.
export function MetricRow({ label, level, wide = false, children }: MetricRowProps) {
  return (
    <div className={METRIC_ROW}>
      <dt className={cn(LABEL, wide && 'lg:max-xl:col-start-1 lg:max-xl:row-start-1')}>{label}</dt>
      <dd
        className={cn(
          'min-w-0',
          wide && 'lg:max-xl:col-span-2 lg:max-xl:col-start-1 lg:max-xl:row-start-1',
        )}
      >
        <div
          className={cn(
            'flex items-start justify-between gap-2 min-[641px]:gap-3',
            wide && 'lg:max-xl:flex-wrap lg:max-xl:justify-end',
          )}
        >
          <div
            className={cn('min-w-0 flex-1', wide && 'lg:max-xl:order-last lg:max-xl:basis-full')}
          >
            {children}
          </div>
          {level && <LevelBadge level={level} />}
        </div>
      </dd>
    </div>
  )
}
