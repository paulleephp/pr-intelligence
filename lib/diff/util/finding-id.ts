import type { Pattern } from '@/types/diff/pattern'

// The finding with the line number it was found on. With no line number (or 0), the finding is
// returned as it is, with no `line` key.
export const withLine = (pattern: Pattern, line: number | undefined): Pattern =>
  line ? { ...pattern, line } : pattern

// The finding with the line number it was found on in the old file, for a removed line; with no
// line number (or 0), the finding is returned as it is.
export const withOldLine = (pattern: Pattern, oldLine: number | undefined): Pattern =>
  oldLine ? { ...pattern, oldLine } : pattern

// The finding's id: `<ruleId>:<filename>:<line>`, `<ruleId>:<filename>:old<oldLine>` for a removed
// line, or `<ruleId>:<filename>` when it has neither (e.g. a rule that matches the file's path).
export const buildFindingId = ({ ruleId, filename, line, oldLine }: Pattern): string => {
  if (line) return `${ruleId}:${filename}:${line}`
  if (oldLine) return `${ruleId}:${filename}:old${oldLine}`
  return `${ruleId}:${filename}`
}

// A copy of the finding with its id (from buildFindingId) added.
export const withFindingId = (pattern: Pattern): Pattern => ({
  ...pattern,
  id: buildFindingId(pattern),
})
