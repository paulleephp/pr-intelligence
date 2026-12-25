import type { AuthCheckChange, Pattern } from '@/lib/types/diff/pattern'
import type { CheckFile, CheckRow } from '@/types/ui/report'
import { pluralize } from './format'

// D27: more distinct lines than this in one file, and the rest go behind "Show N more".
export const SHOWN_CHECK_ROWS = 5

const CHANGE_ORDER: readonly AuthCheckChange[] = ['removed', 'changed']

const changeOf = (finding: Pattern): AuthCheckChange => finding.change ?? 'removed'

// Whether a rule's findings carry a removed/changed marker (R002 since S7.2-T15), so its row
// opens to file blocks (D27) rather than one row per finding.
export const hasCheckChanges = (findings: readonly Pattern[]): boolean =>
  findings.some((finding) => finding.change)

// Rows go removed before changed, then most repeats first, then by first line number (D27).
const compareRows = (a: CheckRow, b: CheckRow): number =>
  CHANGE_ORDER.indexOf(a.change) - CHANGE_ORDER.indexOf(b.change) ||
  b.lines.length - a.lines.length ||
  (a.lines[0] ?? 0) - (b.lines[0] ?? 0)

// Findings with the same change, the same file side (old or new) and the same trimmed evidence
// share one row, with all their line numbers.
function groupRows(findings: readonly Pattern[]): CheckRow[] {
  const rows = new Map<string, CheckRow>()
  for (const finding of findings) {
    const change = changeOf(finding)
    const old = finding.oldLine !== undefined
    const code = (finding.evidence ?? finding.message).trim()
    const key = `${change}:${old}:${code}`
    const row = rows.get(key) ?? { change, code, old, lines: [] }
    const line = finding.oldLine ?? finding.line
    if (line !== undefined) row.lines.push(line)
    rows.set(key, row)
  }
  for (const row of rows.values()) row.lines.sort((a, b) => a - b)
  return [...rows.values()].sort(compareRows)
}

/** One block per file, most findings first; files with as many keep the findings' order. */
export function groupCheckFiles(findings: readonly Pattern[]): CheckFile[] {
  const byFile = new Map<string, Pattern[]>()
  for (const finding of findings) {
    byFile.set(finding.filename, [...(byFile.get(finding.filename) ?? []), finding])
  }
  return [...byFile]
    .map(([filename, list]) => ({
      filename,
      removed: list.filter((finding) => changeOf(finding) === 'removed').length,
      changed: list.filter((finding) => changeOf(finding) === 'changed').length,
      rows: groupRows(list),
    }))
    .sort((a, b) => b.removed + b.changed - (a.removed + a.changed))
}

/** "1 check removed", "20 checks removed", "2 checks changed" or "8 removed · 2 changed". */
export function describeCheckTally({ removed, changed }: CheckFile): string {
  if (removed > 0 && changed > 0) return `${removed} removed · ${changed} changed`
  return removed > 0
    ? `${pluralize(removed, 'check')} removed`
    : `${pluralize(changed, 'check')} changed`
}

/** "Old line 88", "Old lines 14, 31" or "Line 52": old only for lines in the old file. */
export function describeCheckLines({ old, lines }: CheckRow): string {
  const label = old ? 'Old line' : 'Line'
  return `${label}${lines.length === 1 ? '' : 's'} ${lines.join(', ')}`
}
