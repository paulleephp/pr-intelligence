import type { Pattern } from '@/lib/types/diff/pattern'

// The finding's id: `<ruleId>:<filename>:<line>`, `<ruleId>:<filename>:old<oldLine>` for a removed
// line, or `<ruleId>:<filename>` when it has neither (e.g. a rule that matches the file's path).
// Shared by the engine and the frontend (S8-C6), so the frontend never imports lib/diff.
export const buildFindingId = ({ ruleId, filename, line, oldLine }: Pattern): string => {
  if (line) return `${ruleId}:${filename}:${line}`
  if (oldLine) return `${ruleId}:${filename}:old${oldLine}`
  return `${ruleId}:${filename}`
}
