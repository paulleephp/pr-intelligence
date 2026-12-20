import { z } from 'zod'
import { PRFileStatus } from '../diff/constants/file'
import { RISK_RULES, type RiskRuleId } from '../diff/util/risk-scoring'

// Only rules in the rule table, so a typo in a hand-written label fails loudly.
const ruleIds = Object.keys(RISK_RULES) as [RiskRuleId, ...RiskRuleId[]]

const evalCaseFileSchema = z.object({
  filename: z.string().min(1),
  status: z.enum(PRFileStatus),
  patch: z.string(),
})

/** One hand-labelled case file in scripts/rule-eval/cases/. */
export const evalCaseSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  source: z.string().min(1),
  expected: z.array(z.enum(ruleIds)),
  notes: z.string().optional(),
  files: z.array(evalCaseFileSchema).min(1),
})
