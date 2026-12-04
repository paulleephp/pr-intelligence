import Image from "next/image";
import type { PRSummaryProps } from "@/types/ui/components";
import { countChangedFiles } from "./_lib/change-summary";
import { PR_STATE_STYLES } from "./_lib/file-display";
import { SEVERITY_ORDER } from "./_lib/severity";
import { CARD, LABEL } from "./_lib/surfaces";
import { BlastRadiusCard } from "./BlastRadius";
import { LineChanges } from "./report/LineChanges";
import { StatTile } from "./report/StatTile";
import { SeverityBadge } from "./severity/SeverityBadge";
import { SeverityBar } from "./severity/SeverityBar";

export function PRSummary({ report }: PRSummaryProps) {
  const { metadata, analysis } = report;
  const { totalLinesAdded, totalLinesRemoved } = analysis.prChangeSummary;
  const changedCount = countChangedFiles(analysis.prChangeSummary);
  const { aggregate, blastRadius } = analysis.analysis;
  const { severityCounts, totalFindings, overallSeverity } = aggregate;
  const stateStyle = PR_STATE_STYLES[metadata.state];
  const linesChanged = totalLinesAdded + totalLinesRemoved;

  return (
    <section className={CARD}>
      <div className="flex flex-col gap-4 min-[641px]:flex-row min-[641px]:items-start min-[641px]:justify-between">
        <div className="min-w-0 space-y-2">
          <a
            href={metadata.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block"
          >
            <p className="text-faint text-xs">
              PR #{metadata.number} · <span className={stateStyle.text}>{stateStyle.label}</span>
            </p>
            <h2 className="mt-1 font-semibold text-xl transition-colors group-hover:text-cta">
              {metadata.title}
            </h2>
          </a>
          <div className="flex items-center gap-2 text-secondary">
            <Image
              src={metadata.user.avatar_url}
              alt={metadata.user.login}
              width={24}
              height={24}
              className="rounded-full"
            />
            <span>@{metadata.user.login}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={LABEL}>Overall risk</span>
          {overallSeverity ? (
            <SeverityBadge severity={overallSeverity} />
          ) : (
            <SeverityBadge severity="none" label="No risks" />
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 min-[641px]:grid-cols-3">
        <StatTile label="Files changed" value={changedCount} />
        <StatTile
          label="Lines changed"
          value={linesChanged}
          hint={`+${totalLinesAdded} / −${totalLinesRemoved}`}
        />
        <StatTile label="Risk findings" value={totalFindings} />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          {totalFindings > 0 ? (
            <>
              <h3 className={`mb-3 font-bold ${LABEL}`}>Severity distribution</h3>
              <SeverityBar
                counts={severityCounts}
                order={SEVERITY_ORDER}
                ariaLabel={`${totalFindings} findings by severity`}
              />
            </>
          ) : (
            <>
              <h3 className={`mb-3 font-bold ${LABEL}`}>Line changes</h3>
              <LineChanges summary={analysis.prChangeSummary} />
            </>
          )}
        </div>
        <div className="min-w-0">
          <BlastRadiusCard blastRadius={blastRadius} />
        </div>
      </div>
    </section>
  );
}
