import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { AuthCheckChange, Pattern } from '@/lib/types/diff/pattern'

/**
 * An R02 finding (S7.2-T15). A removed check is on an old-file line by default; pass side 'line'
 * for a new-file line, as an edited check or an added `@Public()` has.
 */
export const authFinding = (
  filename: string,
  change: AuthCheckChange,
  lineNumber: number,
  evidence = `check at ${lineNumber}`,
  side: 'oldLine' | 'line' = change === 'removed' ? 'oldLine' : 'line',
): Pattern => ({
  ruleId: RULE_IDS.AUTH_CHECK,
  severity: 'high',
  filename,
  message: `Authentication/authorization check ${change} in ${filename}: "x"`,
  evidence,
  change,
  [side]: lineNumber,
})
