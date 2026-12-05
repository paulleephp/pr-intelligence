import { useCallback, useState } from "react";
import type { PRReportProps, PRResultsProps } from "@/types/ui/components";
import { getUnscannedChangedFiles } from "./_lib/change-summary";
import { AffectedAreas } from "./AffectedAreas";
import { ChangedFilesTable } from "./ChangedFilesTable";
import { FilesByType } from "./FilesByType";
import { LoadingLayer } from "./loading/LoadingLayer";
import { PRDashboard } from "./PRDashboard";
import { PRSummary } from "./PRSummary";
import { RiskIndicator } from "./RiskIndicator";

export function PRResults({ report, loading }: PRResultsProps) {
  const [wasLoading, setWasLoading] = useState(loading);
  const [fading, setFading] = useState(false);
  const endFade = useCallback(() => setFading(false), []);

  // Set during render, so the layer is never missing for a frame. After an error there is
  // no report to fade into, and the layer goes at once.
  if (loading !== wasLoading) {
    setWasLoading(loading);
    setFading(!loading && report !== null);
  }

  const visibleReport = loading ? null : report;

  if (!loading && !visibleReport) {
    return null;
  }

  return (
    <div className="relative mt-12">
      {(loading || fading) && <LoadingLayer done={!loading} onGone={endFade} />}
      {visibleReport && <PRReportSections report={visibleReport} />}
    </div>
  );
}

function PRReportSections({ report }: PRReportProps) {
  const { analysis } = report;
  const { aggregate } = analysis.analysis;
  const unscannedCount = getUnscannedChangedFiles(analysis).length;

  return (
    <div className="space-y-8">
      <PRSummary report={report} />
      {/* With no findings, PRSummary shows the line changes instead (D3). */}
      {aggregate.totalFindings > 0 && <PRDashboard analysis={analysis} />}
      <AffectedAreas analysis={analysis} />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-5">
        {/* On phones Files by type sits between Risk indicators and Changed files (D11). */}
        <div className="grid min-w-0 grid-cols-1 gap-8 lg:col-span-2">
          <RiskIndicator aggregate={aggregate} unscannedCount={unscannedCount} />
          <FilesByType analysis={analysis} />
        </div>
        <div className="min-w-0 lg:col-span-3">
          <ChangedFilesTable analysis={analysis} />
        </div>
      </div>
    </div>
  );
}
