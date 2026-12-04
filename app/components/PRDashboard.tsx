import type { PRDashboardProps } from "@/types/ui/components";
import type { SeverityCountMap } from "@/types/ui/report";
import { countChangedFiles, getUnscannedChangedFiles } from "./_lib/change-summary";
import { NOT_SCANNED_LABEL, NOT_SCANNED_REASONS } from "./_lib/file-display";
import { pluralize } from "./_lib/format";
import { FILE_SEVERITY_ORDER, SEVERITY_STYLES } from "./_lib/severity";
import { CARD, CARD_TITLE } from "./_lib/surfaces";
import { LineChanges } from "./report/LineChanges";

export function PRDashboard({ analysis }: PRDashboardProps) {
  const summary = analysis.prChangeSummary;
  const { fileSeverityCounts, fileSeverity } = analysis.analysis.aggregate;
  const flaggedFiles = Object.values(fileSeverityCounts).reduce((sum, n) => sum + n, 0);
  const changedCount = countChangedFiles(summary);
  const unscannedChanged = getUnscannedChangedFiles(analysis);
  const unscannedCount = unscannedChanged.length;
  const unscannedUnflagged = unscannedChanged.filter((f) => !fileSeverity[f.filename]).length;
  const cleanFiles = Math.max(changedCount - flaggedFiles - unscannedUnflagged, 0);
  const filesBySeverity: SeverityCountMap = { ...fileSeverityCounts, none: cleanFiles };
  const maxFiles = Math.max(...Object.values(filesBySeverity).map((n) => n ?? 0), 1);

  return (
    <section className={`grid gap-8 lg:grid-cols-2 ${CARD}`}>
      <div>
        <h2 className={CARD_TITLE}>Files by severity</h2>
        <ul className="space-y-3">
          {FILE_SEVERITY_ORDER.map((level) => {
            const count = filesBySeverity[level] ?? 0;
            const style = SEVERITY_STYLES[level];
            const width = `${(count / maxFiles) * 100}%`;
            return (
              <li key={level} className="grid grid-cols-[5rem_1fr_2.5rem] items-center gap-3">
                <span className={style.text}>{style.label}</span>
                <div className="h-2.5 overflow-hidden rounded-[1px] bg-page">
                  <div className={`h-full rounded-[1px] ${style.bar}`} style={{ width }} />
                </div>
                <span className="text-right font-bold tabular-nums">{count}</span>
              </li>
            );
          })}
        </ul>
        {unscannedCount > 0 && (
          <p className="mt-3 text-faint">
            {NOT_SCANNED_LABEL}: {pluralize(unscannedCount, "file")} {NOT_SCANNED_REASONS}
          </p>
        )}
      </div>

      <div>
        <h2 className={CARD_TITLE}>Line changes</h2>
        <LineChanges summary={summary} />
      </div>
    </section>
  );
}
