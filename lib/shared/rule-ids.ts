// Each risk rule's id, named by what it checks, so code names a rule instead of spelling its id.
// RISK_RULES (lib/diff/util/risk-scoring.ts) has exactly these ids as keys. Here, not in
// lib/diff, so the frontend can import it. Numbered with no gaps, in the order the rules were
// added: when a rule is retired, the ones after it move down.
export const RULE_IDS = {
  AUTH_FILES: 'R01',
  AUTH_CHECK: 'R02',
  SECRET: 'R03',
  CRYPTO_ALGO: 'R04',
  PASSWORD_HASHING: 'R05',
  SECURITY_PATH: 'R06',
  UNSAFE_NAVIGATION: 'R07',
  DANGEROUS_CODE: 'R08',
  OAUTH_STATE: 'R09',
  SQL_FROM_STRINGS: 'R10',
  TLS_CHECK_OFF: 'R11',
  JWT_UNVERIFIED: 'R12',
  WEAK_RANDOM: 'R13',
  FAIL_OPEN: 'R14',
  OPEN_CORS: 'R15',
} as const

export type RiskRuleId = (typeof RULE_IDS)[keyof typeof RULE_IDS]
