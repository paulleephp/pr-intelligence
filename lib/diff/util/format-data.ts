import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { SecretScanType } from '@/lib/types/diff/secret'
import type { FormatDataArgs } from '@/lib/types/diff/util/format-data'
import { SECRET_MESSAGES } from '../constants/secret/rules'
import { RISK_RULES } from './risk-scoring'

// R03's message for each kind of secret check, given the name of the check that matched.
const SECRET_FOUND_MESSAGES: Record<SecretScanType, (pattern: string) => string> = {
  secret: (pattern) => SECRET_MESSAGES[pattern] ?? `Potential secret detected: ${pattern}`,
  apiKey: (pattern) => `Potential API key detected: ${pattern}`,
  password: (pattern) => `Potential password detected: ${pattern}`,
  ssh: () => 'Potential SSH key detected',
}

/** R03's finding for a secret check of kind `type` that matched in `filename`. */
export const buildSecretFinding = (type: SecretScanType, filename: string, pattern: string) =>
  formatData({
    ruleId: RULE_IDS.SECRET,
    filename,
    message: SECRET_FOUND_MESSAGES[type](pattern),
  })

const formatData = ({ ruleId, filename, message }: FormatDataArgs): Pattern => {
  return {
    ruleId,
    severity: RISK_RULES[ruleId].severity,
    filename,
    message,
    evidence: `Pattern found in file: ${filename}`,
  }
}
