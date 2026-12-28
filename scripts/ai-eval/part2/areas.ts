// What the message names instead of the rule's condition (S7.2-T19): the area a flagged line is
// in, with no claim about what is wrong. "Authentication check potentially removed" says what we
// think; "authentication and authorization" only says where to look.
import { currentRuleId } from '@/lib/diff/util/legacy-rule-ids'

/** The area of each rule Part 2 asks about. */
export const AREAS: Readonly<Record<string, string>> = {
  R02: 'authentication and authorization',
  R06: 'cryptography',
  R07: 'password hashing',
  R09: 'redirects and navigation',
  R10: 'code execution and HTML rendering',
}

/** The frozen cases keep the old rule IDs (S8-C1), so an old or a new ID works. */
export const areaOf = (ruleId: string): string => {
  const area = AREAS[currentRuleId(ruleId)]
  if (!area) throw new Error(`No area for ${ruleId}: add it to part2/areas.ts`)
  return area
}
