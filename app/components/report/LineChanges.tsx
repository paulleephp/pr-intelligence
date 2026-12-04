import type { LineChangesProps } from "@/types/ui/components";
import { countChangedFiles } from "../_lib/change-summary";
import { StatTile } from "./StatTile";

const formatSigned = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

// The heading is the caller's: an h2 in its own card, an h3 inside the summary card.
export function LineChanges({ summary }: LineChangesProps) {
  const { totalLinesAdded, totalLinesRemoved, filesUnchanged } = summary;
  const changedCount = countChangedFiles(summary);
  const netLines = totalLinesAdded - totalLinesRemoved;
  const totalLines = totalLinesAdded + totalLinesRemoved;
  const avgLinesPerFile = changedCount ? Math.round(totalLines / changedCount) : 0;

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Added" value={`+${totalLinesAdded}`} tone="text-status-added" />
        <StatTile label="Removed" value={`−${totalLinesRemoved}`} tone="text-status-removed" />
        <StatTile label="Net" value={formatSigned(netLines)} />
        <StatTile label="Avg / file" value={avgLinesPerFile} hint={`${totalLines} total`} />
      </div>
      <p className="mt-3 text-faint">
        {summary.filesAdded} added · {summary.filesModified} modified · {summary.filesRemoved}{" "}
        removed
        {filesUnchanged > 0 && ` · ${filesUnchanged} unchanged`}
      </p>
    </>
  );
}
