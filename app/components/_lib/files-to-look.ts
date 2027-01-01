import type { FileToReview, FileToReviewKind } from '@/lib/types/diff/files-to-review'
import type { LookGroup, LookRow } from '@/types/ui/report'

// D19 (#161). Not findings: no severity colors, icons or words like "risk".
export const LOOK_TITLE = 'Files to look at'

export const LOOK_INTRO =
  "These changed files often deserve a look. PR Intelligence focuses on JS and TS code, so it doesn't scan the others; they're marked Not scanned in Changed files. Removed test and fixture files are listed here too."

/** Up to this many files, one row each; more go in closed groups by kind. */
export const LOOK_GROUP_THRESHOLD = 10

// A file sits under its first kind in this order. It isn't a ranking.
export const LOOK_KIND_ORDER: readonly FileToReviewKind[] = [
  'migration',
  'env',
  'config',
  'dependencies',
  'ci',
  'infrastructure',
  'script',
  'auth',
  'security',
  'tests',
]

export const LOOK_GROUP_LABELS: Readonly<Record<FileToReviewKind, string>> = {
  migration: 'Migrations',
  env: 'Env files',
  config: 'Config',
  dependencies: 'Dependencies',
  ci: 'CI',
  infrastructure: 'Infrastructure',
  script: 'Scripts',
  auth: 'Auth',
  security: 'Security',
  tests: 'Tests removed',
}

const KIND_LABELS: Readonly<Record<FileToReviewKind, string>> = {
  ...LOOK_GROUP_LABELS,
  migration: 'Migration',
  env: 'Env file',
  script: 'Script',
}

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** What the group heading doesn't say: "Added", "Likely a permission change". */
const entryDetail = ({ change, likelyPermissionChange }: FileToReview): string | null => {
  if (change) return capitalize(change)
  return likelyPermissionChange ? 'Likely a permission change' : null
}

/** "Migration added", "Script, likely a permission change", "Env file". */
export const lookKindLabel = (entry: FileToReview): string => {
  const label = KIND_LABELS[entry.kind]
  if (entry.change) return `${label} ${entry.change}`
  return entry.likelyPermissionChange ? `${label}, likely a permission change` : label
}

/** Up to 10 files: every kind is a tag. */
export const allKindTags = ({ entries }: LookRow): string[] => entries.map(lookKindLabel)

/** In a group: the first kind's detail, then "also <kind>" for the rest. */
export const groupTags = ({ entries }: LookRow): string[] => {
  const [first, ...others] = entries
  const detail = first ? entryDetail(first) : null
  const also = others.map((entry) => `also ${lookKindLabel(entry)}`)
  return detail ? [detail, ...also] : also
}

const kindRank = (kind: FileToReviewKind): number => LOOK_KIND_ORDER.indexOf(kind)

/** One row per file, its kinds in the fixed order; rows by first kind, then path. */
export const buildLookRows = (filesToReview: readonly FileToReview[]): LookRow[] => {
  const entriesByFile = new Map<string, FileToReview[]>()
  for (const entry of filesToReview) {
    const entries = entriesByFile.get(entry.filename) ?? []
    entries.push(entry)
    entriesByFile.set(entry.filename, entries)
  }
  const rows = [...entriesByFile].map(([filename, entries]) => ({
    filename,
    entries: entries.sort((a, b) => kindRank(a.kind) - kindRank(b.kind)),
  }))
  const firstRank = (row: LookRow) => kindRank(row.entries[0]?.kind ?? 'tests')
  return rows.sort((a, b) => firstRank(a) - firstRank(b) || a.filename.localeCompare(b.filename))
}

/** The rows under their first kind, groups in the fixed order, empty ones left out. */
export const groupLookRows = (rows: readonly LookRow[]): LookGroup[] =>
  LOOK_KIND_ORDER.map((kind) => ({
    kind,
    label: LOOK_GROUP_LABELS[kind],
    rows: rows.filter((row) => row.entries[0]?.kind === kind),
  })).filter((group) => group.rows.length > 0)
