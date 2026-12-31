// Each risk rule's id, named by what it checks (S8-C22), so code names a rule instead of
// spelling its id. RISK_RULES (lib/diff/util/risk-scoring.ts) has exactly these ids as keys.
// Here, not in lib/diff, so the frontend can import it (S8-C6). R04 (review size) is retired,
// not reused: size is shown on its own, not as a risk (S8-C19).
export const RULE_IDS = {
  AUTH_FILES: 'R01',
  AUTH_CHECK: 'R02',
  SECRET: 'R03',
  TESTS_REMOVED: 'R05',
  CRYPTO_ALGO: 'R06',
  PASSWORD_HASHING: 'R07',
  SECURITY_PATH: 'R08',
  UNSAFE_NAVIGATION: 'R09',
  DANGEROUS_CODE: 'R10',
  OAUTH_STATE: 'R11',
  SQL_FROM_STRINGS: 'R12',
  TLS_CHECK_OFF: 'R13',
  JWT_UNVERIFIED: 'R14',
  WEAK_RANDOM: 'R15',
  FAIL_OPEN: 'R16',
  OPEN_CORS: 'R17',
} as const

export type RiskRuleId = (typeof RULE_IDS)[keyof typeof RULE_IDS]
