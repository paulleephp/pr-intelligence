import type { FilesByTypeProps } from "@/types/ui/components";
import { FILE_TYPE_LABELS } from "./_lib/file-display";
import { buildFileTypeRows } from "./_lib/file-types";
import { CARD, CARD_TITLE, FILE_TYPE_ROW } from "./_lib/surfaces";

// Neutral colors: a type isn't a risk. No bars (user, 2026-12-04).
export function FilesByType({ analysis }: FilesByTypeProps) {
  const rows = buildFileTypeRows(analysis);

  if (rows.length === 0) {
    return null;
  }

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Files by type</h2>
      <ul aria-label="Files by type" className="file-types">
        {rows.map((row) => (
          <li key={row.type} className={FILE_TYPE_ROW}>
            <span>{FILE_TYPE_LABELS[row.type]}</span>
            <span className="text-right font-bold text-primary tabular-nums">
              {row.files}
              <span className="sr-only">{row.files === 1 ? " file" : " files"}</span>
            </span>
            <span className="text-right font-mono text-xs">
              <span className="sr-only">Lines: </span>
              <span className="text-status-added">+{row.additions}</span>{" "}
              <span className="text-status-removed">−{row.deletions}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
