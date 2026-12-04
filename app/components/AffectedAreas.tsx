import type { AffectedAreasProps } from "@/types/ui/components";
import { buildAffectedAreas } from "./_lib/areas";
import { DEFAULT_STATUS_STYLE, STATUS_STYLES } from "./_lib/file-display";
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
      <div className="grid grid-cols-1 gap-4 min-[641px]:grid-cols-2 lg:grid-cols-3">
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
                  <span
                    className={`shrink-0 rounded border px-2 ${STATUS_STYLES[file.status] ?? DEFAULT_STATUS_STYLE}`}
                  >
                    {file.status}
                  </span>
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
