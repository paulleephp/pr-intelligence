import { IMPORT_LINE } from '../regex/import'

/** An added line a rule matched: its place in `added`, and what matched. */
export type LineHit = { index: number; match: string }

/**
 * The added line a one-finding-per-file rule reports (R012, R013, R015, R016; the user,
 * 2026-12-24): the first match that isn't an import or require line, so the finding points at
 * where the module is used. A file whose only matches are imports still gets one, at the first
 * import: R016's `child_process` import is how `cp.exec(cmd)` is caught, as that call isn't matched.
 */
export const firstUse = (
  added: readonly string[],
  matchOf: (line: string) => string | null,
): LineHit | null => {
  let firstImport: LineHit | null = null
  for (const [index, line] of added.entries()) {
    const match = matchOf(line)
    if (match === null) continue
    if (!IMPORT_LINE.test(line)) return { index, match }
    firstImport ??= { index, match }
  }
  return firstImport
}
