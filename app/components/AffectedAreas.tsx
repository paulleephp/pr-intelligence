import type { AffectedAreasProps } from "@/types/ui/components";
import { buildAffectedAreas } from "./_lib/areas";
import { statusClass } from "./_lib/file-display";
import { pluralize } from "./_lib/format";
import { CARD, CARD_TITLE, COUNT, INSET } from "./_lib/surfaces";
import { SeverityBadge } from "./severity/SeverityBadge";

export function AffectedAreas({ analysis }: AffectedAreasProps) {
  const areas = buildAffectedAreas(analysis);

  if (areas.length === 0) {
    return null;
  }

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Affected areas</h2>
      {/* D11: one column below 1024 px, two from 1024, three from 1280, so the paths keep
          room beside the equal-sized labels. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {areas.map(({ area, label, files }) => (
          <div key={area} className={INSET}>
            <div className="flex items-center justify-between gap-2 border-border border-b px-3 py-2">
              <h3 className="font-bold text-xs">{label}</h3>
              <span className={COUNT}>{pluralize(files.length, "file")}</span>
            </div>
            <ul className="divide-y divide-border">
              {files.map((file) => (
                <li key={file.filename} className="flex items-center gap-2 px-3 py-2 text-xs">
                  <span className="min-w-0 flex-1 truncate font-mono" title={file.filename}>
                    {file.filename}
                  </span>
                  <span className={`shrink-0 ${statusClass(file.status)}`}>{file.status}</span>
                  <SeverityBadge severity={file.severity} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
