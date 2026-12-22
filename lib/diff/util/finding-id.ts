import type { Pattern } from '@/types/diff/pattern'

// The finding with the line number it was found on. With no line number (or 0), the finding is
// returned as it is, with no `line` key.
export const withLine = (pattern: Pattern, line: number | undefined): Pattern =>
  line ? { ...pattern, line } : pattern

// The finding's id: `<ruleId>:<filename>:<line>`, or `<ruleId>:<filename>` when it has no line
// (e.g. a rule that matches the file's path).
export const buildFindingId = ({ ruleId, filename, line }: Pattern): string =>
  line ? `${ruleId}:${filename}:${line}` : `${ruleId}:${filename}`

// A copy of the finding with its id (from buildFindingId) added.
export const withFindingId = (pattern: Pattern): Pattern => ({
  ...pattern,
  id: buildFindingId(pattern),
})
