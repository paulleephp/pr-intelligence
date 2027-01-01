import type { PRSummaryProps } from '@/types/ui/components'
import { CARD } from './_lib/surfaces'
import { OverallRisk } from './summary/OverallRisk'
import { PRHeading } from './summary/PRHeading'
import { SeverityDistribution } from './summary/SeverityDistribution'
import { SummaryTiles } from './summary/SummaryTiles'

/** The report's first card: the PR, its overall risk, the summary tiles and the severity bar. */
export function PRSummary({ report }: PRSummaryProps) {
  const { metadata, analysis } = report
  const { aggregate } = analysis.analysis

  return (
    <section className={CARD}>
      <div className="flex flex-col gap-4 min-[641px]:flex-row min-[641px]:items-start min-[641px]:justify-between">
        <PRHeading metadata={metadata} />
        <OverallRisk severity={aggregate.overallSeverity} />
      </div>
      <SummaryTiles analysis={analysis} />
      <SeverityDistribution aggregate={aggregate} />
    </section>
  )
}
