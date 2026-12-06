import type { FileSeverityCellProps } from "@/types/ui/components";
import {
  NOT_SCANNED_BADGE,
  NOT_SCANNED_HINT,
  NOT_SCANNED_LABEL,
  UNSCANNED_REASON_LABELS,
} from "../_lib/file-display";
import { SEVERITY_LABEL } from "../_lib/severity";
import { SeverityBadge } from "./SeverityBadge";

export function FileSeverityCell({ row }: FileSeverityCellProps) {
  const { severity, unscannedReason } = row;
  const reason = unscannedReason ? UNSCANNED_REASON_LABELS[unscannedReason] : null;

  if (!reason) return <SeverityBadge severity={severity} />;

  if (severity === "none") {
    return (
      <span title={reason} className={`${SEVERITY_LABEL} ${NOT_SCANNED_BADGE}`}>
        {NOT_SCANNED_LABEL}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <SeverityBadge severity={severity} />
      <span title={reason} className="text-[11px] text-faint">
        {NOT_SCANNED_HINT}
      </span>
    </span>
  );
}
