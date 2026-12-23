import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type { SeverityCounts } from '@/lib/types/pr/metadata'
import type { FileSeverity, SeverityStyle } from '@/types/ui/report'

export const SEVERITY_ORDER: readonly PatternSeverity[] = ['critical', 'high', 'medium', 'low']

export const FILE_SEVERITY_ORDER: readonly FileSeverity[] = [...SEVERITY_ORDER, 'none']

// The box of every severity label, "No risks" and "Not scanned" included: all as wide as
// the longest, "Not scanned", and 22 px high (D11). Colors come from SEVERITY_STYLES.
export const SEVERITY_LABEL =
  'inline-flex min-w-[5.75rem] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-px font-medium text-xs'

// design/css/components.css (D5): critical is the only solid badge; high, medium and low have
// a light tint; none is an outline with no fill.
export const SEVERITY_STYLES: Record<FileSeverity, SeverityStyle> = {
  critical: {
    label: 'Critical',
    badge: 'border-sev-critical-badge bg-sev-critical-badge text-sev-critical-badge-text',
    badgeDot: 'bg-sev-critical-badge-text',
    dot: 'bg-sev-critical-mark',
    bar: 'bg-sev-critical-mark',
    text: 'text-sev-critical',
  },
  high: {
    label: 'High',
    badge: 'border-sev-high-border bg-sev-high-fill text-sev-high',
    badgeDot: 'bg-sev-high-mark',
    dot: 'bg-sev-high-mark',
    bar: 'bg-sev-high-mark',
    text: 'text-sev-high',
  },
  medium: {
    label: 'Medium',
    badge: 'border-sev-medium-border bg-sev-medium-fill text-sev-medium',
    badgeDot: 'bg-sev-medium-mark',
    dot: 'bg-sev-medium-mark',
    bar: 'bg-sev-medium-mark',
    text: 'text-sev-medium',
  },
  low: {
    label: 'Low',
    badge: 'border-sev-low-border bg-sev-low-fill text-sev-low',
    badgeDot: 'bg-sev-low-mark',
    dot: 'bg-sev-low-mark',
    bar: 'bg-sev-low-mark',
    text: 'text-sev-low',
  },
  none: {
    label: 'None',
    badge: 'border-sev-none-border bg-transparent text-sev-none',
    badgeDot: 'bg-sev-none-mark',
    dot: 'bg-sev-none-mark',
    bar: 'bg-sev-none-mark',
    text: 'text-sev-none',
  },
}

export const severityRank = (severity: FileSeverity): number =>
  FILE_SEVERITY_ORDER.indexOf(severity)

// Files with a finding, from the file-level counts. Whole-PR findings such as R008 (review
// size) have no file, so they don't count.
export function countFlaggedFiles(fileSeverityCounts: SeverityCounts): number {
  return Object.values(fileSeverityCounts).reduce((sum, n) => sum + n, 0)
}
