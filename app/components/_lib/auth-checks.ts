import type { Pattern } from '@/lib/types/diff/pattern'
import type { RuleCount } from '@/lib/types/pr/metadata'
import type { CheckFile, CheckKind, CheckRow } from '@/types/ui/report'
import { pluralize } from './format'
import { SEVERITY_STYLES } from './severity'

// The rule that reports every removed or changed check (S7.2-T15); the only one with D27's
// file blocks and D28's "auth checks" hints.
export const AUTH_CHECK_RULE_ID = 'R002'

// D27: more distinct lines than this in one file, and the rest go behind "Show N more".
export const SHOWN_CHECK_ROWS = 5

// Rows and tallies go removed, then routes made public, then changed (D28).
const KIND_ORDER: readonly CheckKind[] = ['removed', 'opened', 'changed']

// An added route-opening decorator comes as change "removed" with only a new-file line.
const kindOf = ({ change, line, oldLine }: Pattern): CheckKind => {
  if (change === 'changed') return 'changed'
  return oldLine === undefined && line !== undefined ? 'opened' : 'removed'
}

// Whether a rule's findings carry a removed/changed marker (R002 since S7.2-T15), so its row
// opens to file blocks (D27) rather than one row per finding.
export const hasCheckChanges = (findings: readonly Pattern[]): boolean =>
  findings.some((finding) => finding.change)

// By kind, then most repeats first, then by first line number (D27).
const compareRows = (a: CheckRow, b: CheckRow): number =>
  KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
  b.count - a.count ||
  a.firstLine - b.firstLine

// Findings of the same kind with the same trimmed evidence share one row.
function groupRows(findings: readonly Pattern[]): CheckRow[] {
  const rows = new Map<string, CheckRow>()
  for (const finding of findings) {
    const kind = kindOf(finding)
    const code = (finding.evidence ?? finding.message).trim()
    const key = `${kind}:${code}`
    const line = finding.oldLine ?? finding.line ?? Number.POSITIVE_INFINITY
    const row = rows.get(key)
    if (row) {
      row.count += 1
      row.firstLine = Math.min(row.firstLine, line)
    } else {
      rows.set(key, { kind, code, count: 1, firstLine: line })
    }
  }
  return [...rows.values()].sort(compareRows)
}

/** One block per file, most findings first; files with as many keep the findings' order. */
export function groupCheckFiles(findings: readonly Pattern[]): CheckFile[] {
  const byFile = new Map<string, Pattern[]>()
  for (const finding of findings) {
    byFile.set(finding.filename, [...(byFile.get(finding.filename) ?? []), finding])
  }
  return [...byFile]
    .map(([filename, list]) => {
      const counts: Record<CheckKind, number> = { removed: 0, opened: 0, changed: 0 }
      for (const finding of list) counts[kindOf(finding)] += 1
      return { filename, counts, total: list.length, rows: groupRows(list) }
    })
    .sort((a, b) => b.total - a.total)
}

const SINGLE_KIND: Record<CheckKind, (count: number) => string> = {
  removed: (count) => `${pluralize(count, 'check')} removed`,
  opened: (count) => `${pluralize(count, 'route')} made public`,
  changed: (count) => `${pluralize(count, 'check')} changed`,
}

const MIXED_KIND: Record<CheckKind, (count: number) => string> = {
  removed: (count) => `${count} removed`,
  opened: (count) => `${pluralize(count, 'route')} made public`,
  changed: (count) => `${count} changed`,
}

/** "20 checks removed", "1 route made public", or "3 removed · 1 route made public · 2 changed". */
export function describeCheckTally({ counts }: CheckFile): string {
  const kinds = KIND_ORDER.filter((kind) => counts[kind] > 0)
  if (kinds.length === 1) return SINGLE_KIND[kinds[0]](counts[kinds[0]])
  return kinds.map((kind) => MIXED_KIND[kind](counts[kind])).join(' · ')
}

// D28: totals count a rule once per file; R002's checks are named beside them when a file has
// 2 or more (the server sends findingCount only then).
const authCheckRule = (ruleCounts: readonly RuleCount[]): RuleCount | undefined =>
  ruleCounts.find((rule) => rule.ruleId === AUTH_CHECK_RULE_ID && rule.findingCount)

/** "80 auth checks", under the R002 rule name; null without findingCount. */
export const describeRuleChecks = (rule: RuleCount): string | null =>
  rule.ruleId === AUTH_CHECK_RULE_ID && rule.findingCount
    ? pluralize(rule.findingCount, 'auth check')
    : null

/** The Risk findings tile hint: "80 auth checks in 20 files". */
export function describeChecksHint(ruleCounts: readonly RuleCount[]): string | null {
  const rule = authCheckRule(ruleCounts)
  return rule?.findingCount
    ? `${pluralize(rule.findingCount, 'auth check')} in ${pluralize(rule.count, 'file')}`
    : null
}

/** The note under the severity legend: "…The 80 auth checks removed or changed in 20 files are 20 High findings." */
export function describeChecksNote(ruleCounts: readonly RuleCount[]): string | null {
  const rule = authCheckRule(ruleCounts)
  if (!rule?.findingCount) return null
  const level = SEVERITY_STYLES[rule.severity].label
  return `Each rule counts once per file. The ${pluralize(rule.findingCount, 'auth check')} removed or changed in ${pluralize(rule.count, 'file')} ${rule.count === 1 ? 'is' : 'are'} ${pluralize(rule.count, `${level} finding`)}.`
}

/** A file's R002 findings, for the Changed files hint "20 auth checks". */
export const countAuthChecks = (findings: readonly Pattern[], filename: string): number =>
  findings.filter((f) => f.ruleId === AUTH_CHECK_RULE_ID && f.filename === filename).length
