// What the message names instead of the rule's condition: the area a marked line is in, with no
// claim about what is wrong. "Authentication check potentially removed" says what we think;
// "authentication and authorization" only says where to look.
import { currentRuleId } from '@/lib/diff/util/legacy-rule-ids'
import type { RiskRuleId } from '@/lib/diff/util/risk-scoring'

// R02's name is fixed: the eval's frozen cases depend on it. The newer rules are more specific.
const AUTH = 'authentication and authorization'

/** The area of each rule whose findings may be sent. */
export const AREAS = {
  R02: AUTH,
  R04: 'cryptography',
  R05: 'password hashing',
  R07: 'redirects and navigation',
  R08: 'code execution and HTML rendering',
  R09: 'OAuth login (state and nonce)',
  R10: 'database queries',
  R11: 'TLS and certificates',
  R12: 'token verification (JWT)',
  R13: 'randomness for secrets',
  R14: 'error handling around auth checks',
  R15: 'cross-origin access (CORS)',
} as const satisfies Partial<Record<RiskRuleId, string>>

const isAreaRule = (ruleId: string): ruleId is keyof typeof AREAS => Object.hasOwn(AREAS, ruleId)

/** The eval's frozen cases keep the old rule IDs, so an old or a new ID works. */
export const areaOf = (ruleId: string): string => {
  const current = currentRuleId(ruleId)
  if (!isAreaRule(current)) throw new Error(`No area for ${ruleId}: add it to lib/llm/areas.ts`)
  return AREAS[current]
}
