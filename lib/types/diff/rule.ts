export type SecretCategory = 'api_key' | 'password' | 'ssh_key' | 'private_key' | 'credential'

// The risk rules' ids, from RULE_IDS (S8-C22).
export type { RiskRuleId } from '@/lib/shared/rule-ids'
