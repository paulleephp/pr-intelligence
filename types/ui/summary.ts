import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type { PRAggregate, PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metadata'

// The parts of the PR summary card (PRSummary).

export interface PRHeadingProps {
  metadata: PRMetadata
}

export interface OverallRiskProps {
  severity: PatternSeverity | null
}

export interface SummaryTilesProps {
  analysis: PRAnalysisResponse
}

export interface SeverityDistributionProps {
  aggregate: PRAggregate
}
