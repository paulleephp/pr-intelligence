import { analyzeDiff } from '../diff/core'
import { RISK_RULES } from '../diff/util/risk-scoring'
import { evalCaseSchema } from '../schemas/rule-eval'
import type { CaseOutcome, EvalCase, EvalScore } from '../types/rule-eval/score'
import { toChangedFiles } from './changed-files'
import { formatReport } from './report'
import { scoreOutcomes } from './score'

const flaggedRules = (evalCase: EvalCase): string[] => {
  const changedFiles = toChangedFiles(evalCase.files)
  const { ruleCounts } = analyzeDiff(changedFiles).aggregate
  return ruleCounts.map(({ ruleId }) => ruleId).sort()
}

const toOutcome = (evalCase: EvalCase): CaseOutcome => {
  const expected = [...evalCase.expected].sort()
  const flagged = flaggedRules(evalCase)
  return { id: evalCase.id, expected, flagged }
}

/** Runs our analysis on each labelled case, with no network, and scores it against the labels. */
export const evaluateCases = (cases: EvalCase[]): EvalScore => {
  const outcomes = cases.map(toOutcome)
  const ruleIds = Object.keys(RISK_RULES)
  return scoreOutcomes(ruleIds, outcomes)
}

/** Validates parsed case files, throwing on a bad one. */
export const parseCases = (rawCases: unknown[]): EvalCase[] =>
  rawCases.map((raw) => evalCaseSchema.parse(raw))

/** Validates parsed case files (throws on a bad one) and returns the printable report. */
export const runRuleEval = (rawCases: unknown[]): string =>
  formatReport(evaluateCases(parseCases(rawCases)))
