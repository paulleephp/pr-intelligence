import type { MessageFn } from '@/lib/types/diff/finding'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import { withLine } from './finding-id'
import { firstUse } from './first-use'
import { RISK_RULES, type RiskRuleId } from './risk-scoring'

/**
 * The rule's finding at the first added line one of `patterns` matches (see firstUse), quoting
 * the match. With `onlyIf`, a line counts only when it also matches that (R11: a line of an
 * OAuth request).
 */
export const findRegexFinding = (
  { added, addedLineNumbers }: DiffHunks,
  filename: string,
  patterns: readonly RegExp[],
  ruleId: RiskRuleId,
  buildMessage: MessageFn,
  onlyIf?: RegExp,
): Pattern | null => {
  const hit = firstUse(
    added,
    (line) =>
      onlyIf && !onlyIf.test(line)
        ? null
        : (patterns.map((pattern) => pattern.exec(line)?.[0]).find(Boolean) ?? null),
    addedLineNumbers,
  )
  if (!hit) return null
  const finding: Pattern = {
    ruleId,
    severity: RISK_RULES[ruleId].severity,
    filename,
    message: buildMessage(filename, hit.match.trim()),
    evidence: added[hit.index].trim(),
  }
  return withLine(finding, addedLineNumbers?.[hit.index])
}
