import {
  RESULTS_CELL_BELOW_LG,
  RESULTS_CELL_FROM_LG,
  RESULTS_COLUMN,
  RESULTS_GRID,
} from './_lib/surfaces'
import { BlastRadiusSkeleton } from './loading/BlastRadiusSkeleton'
import { FilesSkeleton } from './loading/FilesSkeleton'
import {
  FileSeveritySkeleton,
  FileTypesSkeleton,
  LineChangesSkeleton,
  ProjectInfoSkeleton,
  RiskSkeleton,
} from './loading/SectionSkeletons'
import { SummarySkeleton } from './loading/SummarySkeleton'

// The layout of a PR with file findings, in the columns and order of PRResults (D22,
// S7.2-T8), so the cards stay in place when the results arrive.
export function PRResultsSkeleton() {
  return (
    <div className="space-y-8">
      <SummarySkeleton />
      <div className={RESULTS_GRID}>
        <div className={RESULTS_COLUMN}>
          <div className="min-w-0">
            <ProjectInfoSkeleton />
          </div>
          <div className="min-w-0">
            <RiskSkeleton />
          </div>
          <div className={RESULTS_CELL_FROM_LG}>
            <FileTypesSkeleton />
          </div>
        </div>
        <div className={RESULTS_COLUMN}>
          <div className="min-w-0">
            <LineChangesSkeleton />
          </div>
          <div className="min-w-0">
            <FileSeveritySkeleton />
          </div>
          <div className={RESULTS_CELL_BELOW_LG}>
            <FileTypesSkeleton />
          </div>
        </div>
      </div>
      <BlastRadiusSkeleton />
      <FilesSkeleton />
    </div>
  )
}
