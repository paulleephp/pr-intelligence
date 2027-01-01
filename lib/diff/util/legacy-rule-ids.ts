import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { RiskRuleId } from './risk-scoring'

// S8-C1 (user, 2026-12-28): the rules were renumbered R01 to R17, in their old order. Saved data
// keeps the old IDs (rule-eval cases and results, AI-eval runs and ratings, the private
// dataset), so scripts that read it next to today's findings map it through this table.
// Retired rules (R003, R004, R005, R006, R009, R011, R017, R018) have no new ID, nor have R008,
// review size, which was R04 until S8-C19 made size its own tile, not a risk, and R010, test
// files removed, which was R05 until S8-C37 retired it.
export const LEGACY_RULE_IDS = {
  R001: RULE_IDS.AUTH_FILES,
  R002: RULE_IDS.AUTH_CHECK,
  R007: RULE_IDS.SECRET,
  R012: RULE_IDS.CRYPTO_ALGO,
  R013: RULE_IDS.PASSWORD_HASHING,
  R014: RULE_IDS.SECURITY_PATH,
  R015: RULE_IDS.UNSAFE_NAVIGATION,
  R016: RULE_IDS.DANGEROUS_CODE,
  R019: RULE_IDS.OAUTH_STATE,
  R020: RULE_IDS.SQL_FROM_STRINGS,
  R021: RULE_IDS.TLS_CHECK_OFF,
  R022: RULE_IDS.JWT_UNVERIFIED,
  R023: RULE_IDS.WEAK_RANDOM,
  R024: RULE_IDS.FAIL_OPEN,
  R025: RULE_IDS.OPEN_CORS,
} as const satisfies Record<string, RiskRuleId>

export type LegacyRuleId = keyof typeof LEGACY_RULE_IDS

const isLegacyRuleId = (ruleId: string): ruleId is LegacyRuleId =>
  Object.hasOwn(LEGACY_RULE_IDS, ruleId)

/** Today's ID for a rule ID from saved data; any other ID comes back unchanged. */
export const currentRuleId = (ruleId: string): string =>
  isLegacyRuleId(ruleId) ? LEGACY_RULE_IDS[ruleId] : ruleId
