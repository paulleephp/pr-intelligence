import type { AffectedAreasProps } from '@/types/ui/components'
import { buildAffectedAreas, NO_AREAS_TEXT } from './_lib/areas'
import { statusClass } from './_lib/file-display'
import { pluralize } from './_lib/format'
import { COUNT, INSET, LABEL } from './_lib/surfaces'
import { BreakablePath } from './report/BreakablePath'
import { SeverityBadge } from './severity/SeverityBadge'

// Part of the Blast radius section (D16). Areas come only from path-rule findings, so a PR
// can have findings and no areas.
export function AffectedAreas({ analysis }: AffectedAreasProps) {
  const areas = buildAffectedAreas(analysis)

  return (
    <div className="min-w-0">
      <h3 className={`mb-3 ${LABEL}`}>Affected areas</h3>
      {areas.length === 0 ? (
        <p className="text-faint">{NO_AREAS_TEXT}</p>
      ) : (
        // Two thirds of the section: two columns from 1280 px, one below (D16).
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {areas.map(({ area, label, files }) => (
            <div key={area} className={INSET}>
              <div className="flex items-center justify-between gap-2 border-border border-b px-3 py-2">
                <h4 className="font-bold text-xs">{label}</h4>
                <span className={COUNT}>{pluralize(files.length, 'file')}</span>
              </div>
              <ul className="divide-y divide-border">
                {files.map((file) => (
                  // At 640 px and below the full path on its own line, as in Changed files'
                  // phone list; status and badge go to the next line.
                  <li
                    key={file.filename}
                    className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs min-[641px]:flex-nowrap"
                  >
                    <span
                      className="min-w-0 basis-full font-mono [overflow-wrap:anywhere] min-[641px]:flex-1 min-[641px]:basis-auto min-[641px]:truncate"
                      title={file.filename}
                    >
                      <BreakablePath filename={file.filename} />
                    </span>
                    <span className={`shrink-0 ${statusClass(file.status)}`}>{file.status}</span>
                    <SeverityBadge severity={file.severity} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
