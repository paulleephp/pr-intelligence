import type { CheckFilesProps, CheckPathProps, CheckRowsProps } from '@/types/ui/components'
import { describeCheckTally, groupCheckFiles, SHOWN_CHECK_ROWS } from '../_lib/auth-checks'
import { cn } from '../_lib/cn'
import { SEVERITY_STYLES } from '../_lib/severity'
import { useDiffAnchors } from '../_lib/use-diff-anchors'
import { BreakablePath } from './BreakablePath'

// D27, D28 (design/many-findings.html): a rule whose findings are removed or changed checks
// (R002) opens to one block per file. Identical lines of code share one row with "12×", so 20
// removed checks in one file aren't 20 near-identical rows. No line numbers: each file name
// links to the file in the PR's diff on GitHub, which shows them better.

// Rows read like a GitHub diff (STYLEGUIDE "Diff rows"): red "−" for a removed line, green "+"
// for a changed check's new line. A route made public is neither, so it gets an amber "!".
const ROW_KINDS = {
  removed: {
    mark: '−',
    label: 'Removed: ',
    row: 'bg-diff-removed-bg',
    sign: 'text-status-removed',
  },
  opened: {
    mark: '!',
    label: 'Added, makes the route public: ',
    row: 'bg-diff-warning-bg',
    sign: 'text-diff-warning',
  },
  changed: {
    mark: '+',
    label: 'Changed: ',
    row: 'bg-diff-added-bg',
    sign: 'text-status-added',
  },
} as const

const PATH = 'min-w-0 font-mono [overflow-wrap:anywhere]'

function CheckRows({ rows }: CheckRowsProps) {
  return (
    <ul className="divide-y divide-card overflow-hidden rounded-inset border border-border bg-card">
      {rows.map((row) => {
        const kind = ROW_KINDS[row.kind]
        return (
          <li
            key={`${row.kind}:${row.code}`}
            className={cn(
              'grid grid-cols-[1.25rem_minmax(0,1fr)_auto] gap-x-1.5 py-1 pr-2 text-xs',
              kind.row,
            )}
          >
            <span
              aria-hidden="true"
              className={cn('text-center font-mono font-semibold', kind.sign)}
            >
              {kind.mark}
            </span>
            <code className="font-mono [overflow-wrap:anywhere]">
              <span className="sr-only">{kind.label}</span>
              {row.code}
            </code>
            <span className="flex items-start gap-1.5">
              {row.kind === 'opened' && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'whitespace-nowrap rounded-full border border-sev-high-border bg-card px-1.5 font-semibold text-[0.6875rem]',
                    SEVERITY_STYLES.high.text,
                  )}
                >
                  makes route public
                </span>
              )}
              {/* How many times this exact line appears in the file. */}
              {row.count > 1 && (
                <span className="whitespace-nowrap font-semibold text-secondary tabular-nums">
                  <span aria-hidden="true">{`${row.count}×`}</span>
                  <span className="sr-only">{`Appears ${row.count} times`}</span>
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

// The file name, linked to its diff once the anchor is ready; plain text until then. A new
// tab, like the page's other GitHub links.
function CheckPath({ filename, href }: CheckPathProps) {
  if (!href) {
    return (
      <span className={PATH}>
        <BreakablePath filename={filename} />
      </span>
    )
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(PATH, 'text-primary underline underline-offset-2')}
    >
      <BreakablePath filename={filename} />
    </a>
  )
}

export function CheckFiles({ findings, prUrl }: CheckFilesProps) {
  const files = groupCheckFiles(findings)
  const anchors = useDiffAnchors(files.map((file) => file.filename))

  return (
    <div className="divide-y divide-border border-border border-t">
      {files.map((file) => {
        const shown = file.rows.slice(0, SHOWN_CHECK_ROWS)
        const hidden = file.rows.slice(SHOWN_CHECK_ROWS)
        const anchor = anchors.get(file.filename)
        return (
          <div key={file.filename} className="px-3 pt-2.5 pb-3">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
              <CheckPath
                filename={file.filename}
                href={prUrl && anchor && `${prUrl}/files#${anchor}`}
              />
              {/* One finding: plain faint text. Two or more: a pill in High, R002's severity,
                  so 20 reads louder than 1 before any line is read. */}
              <span
                className={cn(
                  'shrink-0 text-faint',
                  file.total > 1 && [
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
