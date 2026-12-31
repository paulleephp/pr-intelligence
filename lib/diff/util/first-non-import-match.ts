import { IMPORT_LINE, OPEN_BRACES_IMPORT, TYPE_ONLY_IMPORT } from '../regex/import'

/** An added line a rule matched: its place in `added`, and what matched. */
export type LineHit = { index: number; match: string }

// Where an import opened over several lines closes: the index of the added line with its `}`,
// when the added lines run on one after another to it in the new file; null otherwise.
const getMultiLineImportEnd = (
  added: readonly string[],
  lineNumbers: readonly number[] | undefined,
  start: number,
): number | null => {
  if (!OPEN_BRACES_IMPORT.test(added[start])) return null

  for (let index = start + 1; index < added.length; index++) {
    const follows = lineNumbers?.[index] === (lineNumbers?.[index - 1] ?? Number.NaN) + 1
    if (!follows) return null

    if (added[index].includes('}')) return index
  }
  return null
}

/**
 * The added line a one-finding-per-file rule reports (R06, R07, R09, R10; the user,
 * 2026-12-24): the first match that isn't an import or require line, so the finding points at
 * where the module is used. A file whose only matches are imports still gets one, at the first
 * import: R10's `child_process` import is how `cp.exec(cmd)` is caught, as that call isn't matched.
 * A type-only import never runs, so it's skipped (the user, 2026-12-25): `import type`, or every
 * name with an inline `type`. One over several lines is judged whole when all its lines were
 * added one after another (`lineNumbers`, each added line's number in the new file); otherwise
 * only its first line can be judged, and `import type {` alone is skipped.
 */
export const firstNonImportMatch = (
  added: readonly string[],
  ruleMatchFn: (line: string, index: number) => string | null,
  lineNumbers?: readonly number[],
): LineHit | null => {
  let firstImport: LineHit | null = null
  let index = 0
  while (index < added.length) {
    const line = added[index]
    const end = getMultiLineImportEnd(added, lineNumbers, index)
    const whole = end === null ? line : added.slice(index, end + 1).join(' ')
    if (TYPE_ONLY_IMPORT.test(whole)) {
      index = (end ?? index) + 1
      continue
    }
    const match = ruleMatchFn(line, index)
    if (match !== null) {
      if (!IMPORT_LINE.test(line)) return { index, match }

      firstImport ??= { index, match }
    }
    index++
  }
  return firstImport
}
