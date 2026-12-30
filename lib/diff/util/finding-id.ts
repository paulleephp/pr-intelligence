import { buildFindingId } from '@/lib/shared/finding-id'
import type { Pattern } from '@/lib/types/diff/pattern'

// buildFindingId lives in shared code (S8-C6); the engine keeps importing it from here.
export { buildFindingId }

// The finding with the line number it was found on. With no line number (or 0), the finding is
// returned as it is, with no `line` key.
export const addLineNumber = (pattern: Pattern, line: number | undefined): Pattern =>
  line ? { ...pattern, line } : pattern

// The finding with the line number it was found on in the old file, for a removed line; with no
// line number (or 0), the finding is returned as it is.
export const addOldLineNumber = (pattern: Pattern, oldLine: number | undefined): Pattern =>
  oldLine ? { ...pattern, oldLine } : pattern

// A copy of the finding with its id (from buildFindingId) added.
export const withFindingId = (pattern: Pattern): Pattern => ({
  ...pattern,
  id: buildFindingId(pattern),
})
