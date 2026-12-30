import type { MessageFn } from '@/lib/types/diff/finding'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import { addLineNumber } from './finding-id'
import { firstNonImportMatch, type LineHit } from './first-non-import-match'
import { RISK_RULES, type RiskRuleId } from './risk-scoring'

/** The rule's finding at an added line a rule matched (`hit`), quoting the match. */
export const buildFindingObject = (
  { added, addedLineNumbers }: Pick<DiffHunks, 'added' | 'addedLineNumbers'>,
  filename: string,
  hit: LineHit,
  ruleId: RiskRuleId,
  buildMessage: MessageFn,
): Pattern => {
  const finding: Pattern = {
    ruleId,
    severity: RISK_RULES[ruleId].severity,
    filename,
    message: buildMessage(filename, hit.match.trim()),
    evidence: added[hit.index].trim(),
  }
  return addLineNumber(finding, addedLineNumbers?.[hit.index])
}

/**
 * The rule's finding at the first added line one of `patterns` matches (see
 * firstNonImportMatch), quoting the match. With `onlyIf`, a line counts only when it also matches
 * that (R11: a line of an OAuth request).
 */
export const findRegexFinding = (
  { added, addedLineNumbers }: DiffHunks,
  filename: string,
  patterns: readonly RegExp[],
  ruleId: RiskRuleId,
  buildMessage: MessageFn,
  onlyIf?: RegExp,
): Pattern | null => {
  const hit = firstNonImportMatch(
    added,
    (line) =>
      onlyIf && !onlyIf.test(line)
        ? null
        : (patterns.map((pattern) => pattern.exec(line)?.[0]).find(Boolean) ?? null),
    addedLineNumbers,
  )
  return hit && buildFindingObject({ added, addedLineNumbers }, filename, hit, ruleId, buildMessage)
}
