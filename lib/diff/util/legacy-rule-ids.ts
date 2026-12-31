import type { RiskRuleId } from './risk-scoring'

// S8-C1 (user, 2026-12-28): the rules were renumbered R01 to R17, in their old order. Saved data
// keeps the old IDs (rule-eval cases and results, AI-eval runs and ratings, the private
// dataset), so scripts that read it next to today's findings map it through this table.
// Retired rules (R003, R004, R005, R006, R009, R011, R017, R018) have no new ID, nor has R008,
// review size, which was R04 until S8-C19 made size its own tile, not a risk.
export const LEGACY_RULE_IDS = {
  R001: 'R01',
  R002: 'R02',
  R007: 'R03',
  R010: 'R05',
  R012: 'R06',
  R013: 'R07',
  R014: 'R08',
  R015: 'R09',
  R016: 'R10',
  R019: 'R11',
  R020: 'R12',
  R021: 'R13',
  R022: 'R14',
  R023: 'R15',
  R024: 'R16',
  R025: 'R17',
} as const satisfies Record<string, RiskRuleId>

export type LegacyRuleId = keyof typeof LEGACY_RULE_IDS

const isLegacyRuleId = (ruleId: string): ruleId is LegacyRuleId =>
  Object.hasOwn(LEGACY_RULE_IDS, ruleId)

/** Today's ID for a rule ID from saved data; any other ID comes back unchanged. */
export const currentRuleId = (ruleId: string): string =>
  isLegacyRuleId(ruleId) ? LEGACY_RULE_IDS[ruleId] : ruleId
