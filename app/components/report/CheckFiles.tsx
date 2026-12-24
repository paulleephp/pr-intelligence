import type { CheckFilesProps, CheckRowsProps } from '@/types/ui/components'
import {
  describeCheckLines,
  describeCheckTally,
  groupCheckFiles,
  SHOWN_CHECK_ROWS,
} from '../_lib/auth-checks'
import { cn } from '../_lib/cn'
import { SEVERITY_STYLES } from '../_lib/severity'
import { BreakablePath } from './BreakablePath'

// D27 (design/many-findings.html): a rule whose findings are removed or changed checks (R002)
// opens to one block per file. Identical lines of code share one row with all their line
// numbers, so 20 removed checks in one file aren't 20 near-identical rows.

// Removed: the diff's red. Changed: neutral, not green, as a changed check isn't a good sign.
const SIGNS = {
  removed: { mark: '−', label: 'Removed: ', tone: 'text-status-removed' },
  changed: { mark: '+', label: 'Changed: ', tone: 'text-status-modified' },
} as const

function CheckRows({ rows }: CheckRowsProps) {
  return (
    <ul className="divide-y divide-inset rounded-inset border border-border bg-card">
      {rows.map((row) => {
        const sign = SIGNS[row.change]
        return (
          <li
            key={`${row.change}:${row.old}:${row.code}`}
            className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] gap-x-1.5 py-1.5 pr-2 text-xs"
          >
            <span
              aria-hidden="true"
              className={cn('text-center font-mono font-semibold', sign.tone)}
            >
              {sign.mark}
            </span>
            <code className="font-mono [overflow-wrap:anywhere]">
              <span className="sr-only">{sign.label}</span>
              {row.code}
            </code>
            {/* How many times this exact line appears in the file. */}
            <span className="self-start font-semibold text-secondary tabular-nums">
              {row.lines.length > 1 && `${row.lines.length}×`}
            </span>
            {row.lines.length > 0 && (
              <span className="col-[2/-1] text-faint tabular-nums">{describeCheckLines(row)}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function CheckFiles({ findings }: CheckFilesProps) {
  return (
    <div className="divide-y divide-border border-border border-t">
      {groupCheckFiles(findings).map((file) => {
        const shown = file.rows.slice(0, SHOWN_CHECK_ROWS)
        const hidden = file.rows.slice(SHOWN_CHECK_ROWS)
        // One finding: plain faint text. Two or more: a pill in High, R002's severity, so 20
        // reads louder than 1 before any line is read.
        const many = file.removed + file.changed > 1
        return (
          <div key={file.filename} className="px-3 pt-2.5 pb-3">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
              <span className="min-w-0 font-mono [overflow-wrap:anywhere]">
                <BreakablePath filename={file.filename} />
              </span>
              <span
                className={cn(
                  'shrink-0 text-faint',
                  many && [
                    'rounded-full border px-2 py-px font-semibold',
                    SEVERITY_STYLES.high.badge,
                  ],
                )}
              >
                {describeCheckTally(file)}
              </span>
            </div>
            <CheckRows rows={shown} />
            {/* The summary stays when open and reads "Show fewer", so focus stays on it. */}
            {hidden.length > 0 && (
              <details className="group">
                <summary className="my-1 inline-flex min-h-8 cursor-pointer list-none items-center font-semibold text-secondary text-xs underline [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">{`Show ${hidden.length} more`}</span>
                  <span className="hidden group-open:inline">Show fewer</span>
                </summary>
                <CheckRows rows={hidden} />
              </details>
            )}
          </div>
        )
      })}
    </div>
  )
}
