import type { EvalScore, MissedRule, RuleScore } from '../types/rule-eval/score'

const RULE_HEADER = 'Rule   TP  FP  FN  Precision  Recall'
const NO_VALUE = '-'

const percent = (value: number | null): string =>
  value === null ? NO_VALUE : `${(value * 100).toFixed(0)}%`

const ruleLine = ({ ruleId, truePositives, falsePositives, falseNegatives, ...r }: RuleScore) => {
  const counts = [truePositives, falsePositives, falseNegatives].map((n) => String(n).padStart(3))
  const precision = percent(r.precision).padStart(9)
  const recall = percent(r.recall).padStart(7)
  return `${ruleId.padEnd(5)} ${counts.join(' ')}  ${precision}  ${recall}`
}

const listLines = (title: string, items: MissedRule[]): string[] => {
  const lines = items.map(({ caseId, ruleId }) => `  ${ruleId}  ${caseId}`)
  return [`${title}: ${items.length}`, ...lines]
}

/** Plain text, so the same report prints to the terminal and is saved to results/. */
export const formatReport = (score: EvalScore): string => {
  const ruleLines = score.rules.map(ruleLine)
  const cleanCases = score.cleanCasesWithAlarms.map((id) => `  ${id}`)
  return [
    `Cases: ${score.caseCount}`,
    '',
    RULE_HEADER,
    ...ruleLines,
    '',
    ...listLines('False alarms (flagged, not expected)', score.falseAlarms),
    '',
    ...listLines('Misses (expected, not flagged)', score.misses),
    '',
    `Clean cases with any alarm: ${score.cleanCasesWithAlarms.length}`,
    ...cleanCases,
    '',
  ].join('\n')
}
