import type { FilesToLookAtProps, LookRowsProps } from '@/types/ui/components'
import { LEVEL_BADGE_STYLE } from './_lib/blast-radius'
import {
  allKindTags,
  buildLookRows,
  groupLookRows,
  groupTags,
  LOOK_GROUP_THRESHOLD,
  LOOK_INTRO,
  LOOK_TITLE,
} from './_lib/files-to-look'
import { CARD, CARD_TITLE, COUNT, PILL } from './_lib/surfaces'
import { BreakablePath } from './report/BreakablePath'

// Phones: the path on its own line, the tags under it. Striped like Changed files.
const ROW =
  'flex flex-col items-start gap-2 px-3 py-2 odd:bg-inset min-[641px]:flex-row min-[641px]:items-center min-[641px]:justify-between min-[641px]:gap-x-4'

const TAGS = 'flex flex-wrap gap-1.5 min-[641px]:flex-none min-[641px]:justify-end'

// A closed group's arrow points down, an open one's up (design/css/look.css).
const SUMMARY =
  "flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 font-semibold focus-visible:outline-offset-[-3px] after:ml-auto after:size-2 after:rotate-45 after:border-faint after:border-r-2 after:border-b-2 after:content-[''] group-open:after:-rotate-135 [&::-webkit-details-marker]:hidden"

function LookRows({ rows, tags }: LookRowsProps) {
  return (
    <ul>
      {rows.map((row) => {
        const rowTags = tags(row)
        return (
          <li key={row.filename} className={ROW}>
            <span className="min-w-0 font-mono [overflow-wrap:anywhere]">
              <BreakablePath filename={row.filename} />
            </span>
            {rowTags.length > 0 && (
              <span className={TAGS}>
                {rowTags.map((tag) => (
                  <span key={tag} className={`${PILL} ${LEVEL_BADGE_STYLE}`}>
                    {tag}
                  </span>
                ))}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Changed files a reviewer may want to open that aren't findings (D19); none, no card. */
export function FilesToLookAt({ filesToReview }: FilesToLookAtProps) {
  const rows = buildLookRows(filesToReview)

  if (rows.length === 0) {
    return null
  }

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>
        {LOOK_TITLE} ({rows.length})
      </h2>
      <p className="mb-4 max-w-3xl text-secondary">{LOOK_INTRO}</p>
      {rows.length > LOOK_GROUP_THRESHOLD ? (
        <div className="border-border border-b">
          {groupLookRows(rows).map(({ kind, label, rows: groupRows }) => (
            <details key={kind} className="group border-border border-t">
              <summary className={SUMMARY}>
                {label}
                <span className={COUNT}>{groupRows.length}</span>
              </summary>
              <div className="mb-3">
                <LookRows rows={groupRows} tags={groupTags} />
              </div>
            </details>
          ))}
        </div>
      ) : (
        <LookRows rows={rows} tags={allKindTags} />
      )}
    </section>
  )
}
