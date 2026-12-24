import { IMPORT_LINE, TYPE_ONLY_IMPORT } from '../regex/import'

/** An added line a rule matched: its place in `added`, and what matched. */
export type LineHit = { index: number; match: string }

/**
 * The added line a one-finding-per-file rule reports (R012, R013, R015, R016; the user,
 * 2026-12-24): the first match that isn't an import or require line, so the finding points at
 * where the module is used. A file whose only matches are imports still gets one, at the first
 * import: R016's `child_process` import is how `cp.exec(cmd)` is caught, as that call isn't matched.
 * A type-only import never runs, so it's skipped, every line of it when it spans several:
 * the skip runs on while the added lines follow one another in the file (`lineNumbers`, each
 * added line's number in the new file), up to the `}`. A gap means the rest of the import is
 * unchanged, so the skip stops there; without line numbers it covers the first line only.
 */
export const firstUse = (
  added: readonly string[],
  matchOf: (line: string) => string | null,
  lineNumbers?: readonly number[],
): LineHit | null => {
  let firstImport: LineHit | null = null
  let inTypeImport = false
  for (const [index, line] of added.entries()) {
    const followsPrevious =
      index > 0 && lineNumbers?.[index] === (lineNumbers?.[index - 1] ?? 0) + 1
    if (inTypeImport && followsPrevious) {
      inTypeImport = !line.includes('}')
      continue
    }
    inTypeImport = false
    if (TYPE_ONLY_IMPORT.test(line)) {
      inTypeImport = line.includes('{') && !line.includes('}')
      continue
    }
    const match = matchOf(line)
    if (match === null) continue
    if (!IMPORT_LINE.test(line)) return { index, match }
    firstImport ??= { index, match }
  }
  return firstImport
}
