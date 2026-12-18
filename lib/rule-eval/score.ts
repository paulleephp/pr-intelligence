import type { CaseOutcome, EvalScore, MissedRule, RuleScore } from '../types/rule-eval/score'

const ratio = (hits: number, total: number): number | null => (total === 0 ? null : hits / total)

const scoreRule = (ruleId: string, outcomes: CaseOutcome[]): RuleScore => {
  let truePositives = 0
  let falsePositives = 0
  let falseNegatives = 0
  for (const { expected, flagged } of outcomes) {
    const isExpected = expected.includes(ruleId)
    const isFlagged = flagged.includes(ruleId)
    if (isExpected && isFlagged) truePositives++
    else if (isFlagged) falsePositives++
    else if (isExpected) falseNegatives++
  }
  const precision = ratio(truePositives, truePositives + falsePositives)
  const recall = ratio(truePositives, truePositives + falseNegatives)
  return { ruleId, truePositives, falsePositives, falseNegatives, precision, recall }
}

const difference = (outcomes: CaseOutcome[], from: 'expected' | 'flagged'): MissedRule[] =>
  outcomes.flatMap((outcome) => {
    const other = from === 'flagged' ? outcome.expected : outcome.flagged
    const extra = outcome[from].filter((ruleId) => !other.includes(ruleId))
    return extra.map((ruleId) => ({ caseId: outcome.id, ruleId }))
  })

/**
 * Precision and recall per rule, counted per PR: a rule is right for a PR when it's flagged at
 * least once and the labels expect it. Rules found only in the labels or output are scored too.
 */
export const scoreOutcomes = (ruleIds: string[], outcomes: CaseOutcome[]): EvalScore => {
  const seen = outcomes.flatMap(({ expected, flagged }) => [...expected, ...flagged])
  const allRuleIds = [...new Set([...ruleIds, ...seen])].sort()
  const rules = allRuleIds.map((ruleId) => scoreRule(ruleId, outcomes))
  const falseAlarms = difference(outcomes, 'flagged')
  const misses = difference(outcomes, 'expected')
  const cleanCasesWithAlarms = outcomes
    .filter(({ expected, flagged }) => expected.length === 0 && flagged.length > 0)
    .map(({ id }) => id)
  return { caseCount: outcomes.length, rules, falseAlarms, misses, cleanCasesWithAlarms }
}
