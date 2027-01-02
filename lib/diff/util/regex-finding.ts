import type { MessageFn } from '@/lib/types/diff/finding'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import { addLineNumber } from './finding-id'
import { firstNonImportMatch, type LineHit } from './first-non-import-match'
import { RISK_RULES, type RiskRuleId } from './risk-scoring'

/** A rule's finding as the rule calls build it: which rule, and its message for the match. */
export interface RuleFindingOptions {
  ruleId: RiskRuleId
  buildMessage: MessageFn
}

/** The rule's finding at an added line a rule matched (`hit`), quoting the match. */
export const buildFindingObject = (
  { added, addedLineNumbers }: Pick<DiffHunks, 'added' | 'addedLineNumbers'>,
  filename: string,
  { hit, ruleId, buildMessage }: RuleFindingOptions & { hit: LineHit },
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

/** findRegexFinding's options: the rule's regexes and, with `onlyIf`, a line it must also match. */
export interface RegexFindingOptions extends RuleFindingOptions {
  patterns: readonly RegExp[]
  onlyIf?: RegExp
}

/**
 * The rule's finding at the first added line one of `patterns` matches (see
 * firstNonImportMatch), quoting the match. With `onlyIf`, a line counts only when it also matches
 * that (R09: a line of an OAuth request).
 */
export const findRegexFinding = (
  hunks: DiffHunks,
  filename: string,
  { patterns, onlyIf, ruleId, buildMessage }: RegexFindingOptions,
): Pattern | null => {
  const hit = firstNonImportMatch(
    hunks.added,
    (line) =>
      onlyIf && !onlyIf.test(line)
        ? null
        : (patterns.map((pattern) => pattern.exec(line)?.[0]).find(Boolean) ?? null),
    hunks.addedLineNumbers,
  )
  return hit && buildFindingObject(hunks, filename, { hit, ruleId, buildMessage })
}
