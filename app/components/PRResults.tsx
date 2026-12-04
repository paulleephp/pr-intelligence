import type { PRResultsProps } from "@/types/ui/components";
import { getUnscannedChangedFiles } from "./_lib/change-summary";
import { AffectedAreas } from "./AffectedAreas";
import { ChangedFilesTable } from "./ChangedFilesTable";
import { PRDashboard } from "./PRDashboard";
import { PRResultsSkeleton } from "./PRResultsSkeleton";
import { PRSummary } from "./PRSummary";
import { RiskIndicator } from "./RiskIndicator";

export function PRResults({ report, loading }: PRResultsProps) {
  if (loading) {
    return <PRResultsSkeleton />;
  }

  if (!report) {
    return null;
  }

  const { analysis } = report;
  const { aggregate } = analysis.analysis;
  const unscannedCount = getUnscannedChangedFiles(analysis).length;

  return (
    <div className="mt-12 space-y-8">
      <PRSummary report={report} />
      {/* With no findings, PRSummary shows the line changes instead (D3). */}
      {aggregate.totalFindings > 0 && <PRDashboard analysis={analysis} />}
      <AffectedAreas analysis={analysis} />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-2">
          <RiskIndicator aggregate={aggregate} unscannedCount={unscannedCount} />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <ChangedFilesTable analysis={analysis} />
        </div>
      </div>
    </div>
  );
}
