import type { PRFileStatus } from '../diff/file'

/** A changed file as GitHub's "list PR files" API sends it, cut down to what the rules read. */
export interface EvalCaseFile {
  filename: string
  status: PRFileStatus
  patch: string
}

/** One labelled PR. `expected` is written by hand from the diff, never copied from our output. */
export interface EvalCase {
  id: string
  description: string
  source: string
  expected: string[]
  notes?: string
  files: EvalCaseFile[]
}

/** The rule IDs our analysis flagged for one case, next to the labels. */
export interface CaseOutcome {
  id: string
  expected: string[]
  flagged: string[]
}

export interface RuleScore {
  ruleId: string
  truePositives: number
  falsePositives: number
  falseNegatives: number
  precision: number | null
  recall: number | null
}

export interface MissedRule {
  caseId: string
  ruleId: string
}

export interface EvalScore {
  caseCount: number
  rules: RuleScore[]
  falseAlarms: MissedRule[]
  misses: MissedRule[]
  cleanCasesWithAlarms: string[]
}
