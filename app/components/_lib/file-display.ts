import type { FileType } from '@/lib/types/diff/file'
import type { UnscannedFile, UnscannedReason } from '@/lib/types/pr/metadata'
import type { PRStatus } from '@/types/pr/metadata'
import type { PRStateStyle } from '@/types/ui/report'

// design/css/components.css: status text on a transparent badge, so severity stays the
// loudest color in a row. "modified" is neutral and doesn't look like medium severity.
const STATUS_BADGE = 'border-status-border bg-transparent'

export const STATUS_STYLES: Record<string, string> = {
  added: `${STATUS_BADGE} text-status-added`,
  removed: `${STATUS_BADGE} text-status-removed`,
  deleted: `${STATUS_BADGE} text-status-removed`,
  modified: `${STATUS_BADGE} text-status-modified`,
  renamed: `${STATUS_BADGE} text-status-renamed`,
  copied: `${STATUS_BADGE} text-status-copied`,
  changed: `${STATUS_BADGE} text-secondary`,
}

export const DEFAULT_STATUS_STYLE = STATUS_STYLES.changed

// Every status label as wide as the longest, "unchanged", and 20 px high (D11): inline-block,
// so the box takes the 18 px line height plus its border.
export const statusClass = (status: string) =>
  `inline-block min-w-20 rounded border px-2 text-center text-xs ${STATUS_STYLES[status] ?? DEFAULT_STATUS_STYLE}`

export const UNKNOWN_STATUS = 'unknown'

export const FALLBACK_FILE_TYPE: FileType = 'backend'

export const FILE_TYPE_LABELS: Record<FileType, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  tests: 'Tests',
  docs: 'Docs',
  config: 'Config',
}

export const PR_STATE_STYLES: Record<PRStatus, PRStateStyle> = {
  open: { label: 'Open', text: 'text-state-open' },
  merged: { label: 'Merged', text: 'text-state-merged' },
  closed: { label: 'Closed', text: 'text-state-closed' },
}

// The Not scanned label's hover text in Changed files (D19).
export const UNSCANNED_REASON_LABELS: Record<UnscannedReason, string> = {
  binary: 'Binary file',
  'no-patch': 'No diff available',
  'not-js-ts': 'Not JS or TS',
}

// In the Not scanned sentences, e.g. "(4 not JS or TS, 1 binary)" (D19). Ties keep this order.
const UNSCANNED_REASON_WORDS: Record<UnscannedReason, string> = {
  'not-js-ts': 'not JS or TS',
  binary: 'binary',
  'no-patch': 'no diff',
}

const REASON_ORDER = Object.keys(UNSCANNED_REASON_WORDS) as UnscannedReason[]

/** The reasons present with their counts, largest first: "4 not JS or TS, 1 binary". */
export const describeUnscannedReasons = (files: readonly UnscannedFile[]): string => {
  const counts = new Map<UnscannedReason, number>()
  for (const { reason } of files) counts.set(reason, (counts.get(reason) ?? 0) + 1)
  return REASON_ORDER.filter((reason) => counts.has(reason))
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0))
    .map((reason) => `${counts.get(reason)} ${UNSCANNED_REASON_WORDS[reason]}`)
    .join(', ')
}

export const NOT_SCANNED_LABEL = 'Not scanned'

export const NOT_SCANNED_HINT = 'diff not scanned'

export const NOT_SCANNED_BADGE =
  'border-sev-none-border border-dashed bg-transparent text-secondary'
