import { FilesSkeleton } from "./loading/FilesSkeleton";
import { DashboardSkeleton, FileTypesSkeleton, RiskSkeleton } from "./loading/SectionSkeletons";
import { SummarySkeleton } from "./loading/SummarySkeleton";

// The layout of a PR with findings, so the cards stay in place when the results arrive.
export function PRResultsSkeleton() {
  return (
    <div className="space-y-8">
      <SummarySkeleton />
      <DashboardSkeleton />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <RiskSkeleton />
        </div>
        <div className="min-w-0">
          <FileTypesSkeleton />
        </div>
      </div>
      <FilesSkeleton />
    </div>
  );
}
