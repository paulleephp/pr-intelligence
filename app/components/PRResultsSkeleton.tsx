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

// The layout of a PR with findings, in the order of PRResults (D16), so the cards stay in
// place when the results arrive.
export function PRResultsSkeleton() {
  return (
    <div className="space-y-8">
      <SummarySkeleton />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <ProjectInfoSkeleton />
        </div>
        <div className="min-w-0">
          <RiskSkeleton />
        </div>
        <div className="min-w-0">
          <LineChangesSkeleton />
        </div>
        <div className="min-w-0 lg:row-span-2">
          <FileSeveritySkeleton />
        </div>
        <div className="min-w-0">
          <FileTypesSkeleton />
        </div>
      </div>
      <BlastRadiusSkeleton />
      <FilesSkeleton />
    </div>
  )
}
