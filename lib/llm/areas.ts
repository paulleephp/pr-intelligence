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
  R06: 'cryptography',
  R07: 'password hashing',
  R09: 'redirects and navigation',
  R10: 'code execution and HTML rendering',
  R11: 'OAuth login (state and nonce)',
  R12: 'database queries',
  R13: 'TLS and certificates',
  R14: 'token verification (JWT)',
  R15: 'randomness for secrets',
  R16: 'error handling around auth checks',
  R17: 'cross-origin access (CORS)',
} as const satisfies Partial<Record<RiskRuleId, string>>

const isAreaRule = (ruleId: string): ruleId is keyof typeof AREAS => Object.hasOwn(AREAS, ruleId)

/** The eval's frozen cases keep the old rule IDs, so an old or a new ID works. */
export const areaOf = (ruleId: string): string => {
  const current = currentRuleId(ruleId)
  if (!isAreaRule(current)) throw new Error(`No area for ${ruleId}: add it to lib/llm/areas.ts`)
  return AREAS[current]
}
