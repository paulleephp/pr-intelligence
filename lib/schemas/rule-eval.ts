import { z } from 'zod'
import { PRFileStatus } from '../diff/constants/file'
import { currentRuleId, LEGACY_RULE_IDS, type LegacyRuleId } from '../diff/util/legacy-rule-ids'
import { RISK_RULES, type RiskRuleId } from '../diff/util/risk-scoring'

// Only rules in the rule table, so a typo in a hand-written label fails loudly. Saved cases keep
// the old IDs, read as today's through the one table; a new case may use either.
const ruleIds = [...Object.keys(RISK_RULES), ...Object.keys(LEGACY_RULE_IDS)] as [
  RiskRuleId | LegacyRuleId,
  ...(RiskRuleId | LegacyRuleId)[],
]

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
  expected: z.array(z.enum(ruleIds).transform((ruleId) => currentRuleId(ruleId) as RiskRuleId)),
  notes: z.string().optional(),
  files: z.array(evalCaseFileSchema).min(1),
})

const baselineEntrySchema = z.object({
  caseId: z.string().min(1),
  ruleId: z.string().min(1),
  why: z.string().min(1).optional(),
})

/** scripts/rule-eval/baseline.json: the false alarms and misses the rules have today. */
export const ruleEvalBaselineSchema = z.object({
  falseAlarms: z.array(baselineEntrySchema),
  misses: z.array(baselineEntrySchema),
})
