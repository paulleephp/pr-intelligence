import type { AffectedAreasProps } from '@/types/ui/components'
import { buildAffectedAreas, NO_AREAS_TEXT } from './_lib/areas'
import { statusClass } from './_lib/file-display'
import { pluralize } from './_lib/format'
import { COUNT, INSET, LABEL } from './_lib/surfaces'
import { StartCutPath } from './report/StartCutPath'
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
                  // The path on its own line at every width, status and badge on the next
                  // (user, 2026-12-18). On phones the full path wraps after a "/"; above
                  // 640 px it's cut from the start if it still doesn't fit.
                  <li
                    key={file.filename}
                    className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs"
                  >
                    <StartCutPath
                      path={file.filename}
                      wrapOnPhone
                      className="min-w-0 basis-full font-mono"
                    />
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
