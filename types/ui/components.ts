import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { BlastRadius, BlastRadiusLevel } from "@/lib/types/diff/blast-radius";
import type { PrChangeSummary } from "@/lib/types/diff/summary";
import type { PRAggregate, PRAnalysisResponse } from "@/lib/types/pr/metadata";
import type { ChangedFileRow, FileSeverity, PRReport, SeverityCountMap } from "./report";

export interface StatTileProps {
  label: string;
  value: string | number;
  tone?: string;
  hint?: string;
}

export interface SeverityBadgeProps {
  severity: FileSeverity;
  label?: string;
}

export interface SeverityBarProps {
  counts: SeverityCountMap;
  order: readonly FileSeverity[];
  ariaLabel: string;
}

export interface FileSeverityCellProps {
  row: ChangedFileRow;
}

export interface ChangedFilesTableProps {
  analysis: PRAnalysisResponse;
}

export interface PRDashboardProps {
  analysis: PRAnalysisResponse;
}

export interface PRResultsProps {
  report: PRReport | null;
  loading: boolean;
}

export interface PRSummaryProps {
  report: PRReport;
}

export interface AffectedAreasProps {
  analysis: PRAnalysisResponse;
}

export interface RiskIndicatorProps {
  aggregate: PRAggregate;
  /** Changed files that weren't scanned; mentioned only when there are no findings. */
  unscannedCount?: number;
}

export interface NoFindingsProps {
  unscannedCount: number;
}

export interface LineChangesProps {
  summary: PrChangeSummary;
}

export interface PRFormProps {
  url: string;
  setUrl: Dispatch<SetStateAction<string>>;
  loading: boolean;
  error: string | null;
  onAnalyze: (url: string) => void;
}

export interface BlastRadiusCardProps {
  blastRadius: BlastRadius;
}

export interface LevelBadgeProps {
  level: BlastRadiusLevel;
}

export interface MetricRowProps {
  label: string;
  level?: BlastRadiusLevel;
  children: ReactNode;
}

export interface ModuleListProps {
  modules: readonly string[];
}
