import { cn } from '../_lib/cn'
import { CARD, CARD_TITLE, COUNT, INSET, LABEL, METRIC_ROW } from '../_lib/surfaces'
import { Sk, SkBadge } from './Sk'

const METRICS = [
  { label: 'Files', width: '12ch', level: true },
  { label: 'Modules', width: '9ch', level: true },
  { label: 'Largest file', width: '16ch', level: true },
  { label: 'Tests', width: '18ch', level: false },
]

const AREAS = ['a', 'b']

// BlastRadiusSection: the details beside Affected areas from 1024 px (D16).
export function BlastRadiusSkeleton() {
  return (
    <section className={CARD}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className={cn(CARD_TITLE, 'mb-0')}>
          <Sk w="12ch" />
        </p>
        <SkBadge w="6ch" />
      </div>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          {/* D23: both sub-headings read the same in every result, so they show as text. */}
          <p className={`mb-3 ${LABEL}`}>Summary</p>
          <div className={`divide-y divide-border ${INSET}`}>
            {METRICS.map(({ label, width, level }) => (
              <div key={label} className={METRIC_ROW}>
                <p className={LABEL}>{label}</p>
                <div className="flex items-start justify-between gap-2">
                  <Sk w={width} />
                  {level && <SkBadge w="6ch" />}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <p className={`mb-3 ${LABEL}`}>Affected areas</p>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {AREAS.map((area) => (
              <div key={area} className={INSET}>
                <div className="flex items-center justify-between gap-2 border-border border-b px-3 py-2 text-xs">
                  <Sk w="8ch" />
                  <span className={COUNT}>
                    <Sk w="5ch" />
                  </span>
                </div>
                <p className="px-3 py-2 text-xs">
                  <Sk w="18ch" />
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
