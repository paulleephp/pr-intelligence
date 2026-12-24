import { IMPORT_LINE, TYPE_ONLY_IMPORT } from '../regex/import'

/** An added line a rule matched: its place in `added`, and what matched. */
export type LineHit = { index: number; match: string }

/**
 * The added line a one-finding-per-file rule reports (R012, R013, R015, R016; the user,
 * 2026-12-24): the first match that isn't an import or require line, so the finding points at
 * where the module is used. A file whose only matches are imports still gets one, at the first
 * import: R016's `child_process` import is how `cp.exec(cmd)` is caught, as that call isn't matched.
 * A type-only import never runs, so it's skipped, every line of it when it spans several.
 */
export const firstUse = (
  added: readonly string[],
  matchOf: (line: string) => string | null,
): LineHit | null => {
  let firstImport: LineHit | null = null
  let inTypeImport = false
  for (const [index, line] of added.entries()) {
    // An `import type {` without its `}` runs on to the line that closes the braces.
    if (inTypeImport) {
      inTypeImport = !line.includes('}')
      continue
    }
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
