// Patches in GitHub's unified diff format: a hunk header, then one line per change, each starting
// with `+` (added), `-` (removed) or a space (unchanged).

const ADDED = '+'
const REMOVED = '-'

// A hunk header's line range: GitHub leaves out the count when it's 1.
const range = (start: number, count: number): string =>
  count === 1 ? `${start}` : `${start},${count}`

/** A new file's patch: every line added. */
export const addedPatch = (lines: string[]): string => {
  const header = `@@ -0,0 +${range(1, lines.length)} @@`
  const body = lines.map((line) => `${ADDED}${line}`)
  return [header, ...body].join('\n')
}

/** A deleted file's patch: every line removed. */
export const removedPatch = (lines: string[]): string => {
  const header = `@@ -${range(1, lines.length)} +0,0 @@`
  const body = lines.map((line) => `${REMOVED}${line}`)
  return [header, ...body].join('\n')
}

/**
 * One hunk of a changed file, starting at the same line in the old and new file. Each line
 * already starts with `+`, `-` or a space.
 */
export const changedHunk = (start: number, lines: string[]): string => {
  const oldCount = lines.filter((line) => !line.startsWith(ADDED)).length
  const newCount = lines.filter((line) => !line.startsWith(REMOVED)).length
  const header = `@@ -${range(start, oldCount)} +${range(start, newCount)} @@`
  return [header, ...lines].join('\n')
}

/** How many lines a patch adds and removes, as GitHub counts them for a file. */
export const countChanges = (
  patch: string | undefined,
): { additions: number; deletions: number } => {
  const lines = patch?.split('\n').filter((line) => !line.startsWith('@@')) ?? []
  const additions = lines.filter((line) => line.startsWith(ADDED)).length
  const deletions = lines.filter((line) => line.startsWith(REMOVED)).length
  return { additions, deletions }
}
