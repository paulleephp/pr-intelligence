export type SecretCategory = 'api_key' | 'password' | 'ssh_key' | 'private_key' | 'credential'

// The risk rules' ids. RISK_RULES (lib/diff/util/risk-scoring.ts) must have exactly these
// keys, so a new rule is added to both. Here so the frontend needn't import lib/diff (S8-C6).
// R04 (review size) is retired, not reused: size is shown on its own, not as a risk (S8-C19).
export type RiskRuleId =
  | 'R01'
  | 'R02'
  | 'R03'
  | 'R05'
  | 'R06'
  | 'R07'
  | 'R08'
  | 'R09'
  | 'R10'
  | 'R11'
  | 'R12'
  | 'R13'
  | 'R14'
  | 'R15'
  | 'R16'
  | 'R17'
