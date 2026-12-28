// "Ask Claude" eligibility (S7-T1; the user, 2026-12-28): every code rule's findings may be sent
// except secrets (R03); rules with no line are decided by the rule alone. A finding that may be
// sent still stays out when its file is a secrets file, a test, or a path that's never sent, or
// when its window may hold a secret. The 3-per-rule cap is applied when the message is built.
import { RISK_RULES, type RiskRuleId } from '@/lib/diff/util/risk-scoring'
import type { Eligibility } from '@/lib/types/llm/ask-claude'
import { AREAS } from './areas'
import { MAX_FINDINGS_PER_RULE } from './constants'
import { isListed, isTestCode } from './exclusions'

/** The rule whose findings keep their whole file out. */
export const SECRETS_RULE: RiskRuleId = 'R03'

// The sentences are D33's (#280): they claim only what the tool does, and the visitor, not us,
// sends the prompt.
const SENT: Eligibility = { outcome: 'sent', reason: 'Goes in the prompt for Claude.' }
const DETERMINISTIC: Eligibility = {
  outcome: 'deterministic',
  reason: 'Decided by the rule alone: it has no line of code to send.',
}

/** The sentence for each outcome a finding gets past its rule. */
export const FINDING_ELIGIBILITY = {
  secretsFile: {
    outcome: 'excluded-file',
    reason: `This file has an ${SECRETS_RULE} finding, so nothing from it is sent.`,
  },
  excludedPath: {
    outcome: 'excluded-file',
    reason: 'Config, environment and migration files are never sent.',
  },
  notInPatch: {
    outcome: 'excluded-file',
    reason: "Its line isn't in the patch GitHub sent.",
  },
  test: {
    outcome: 'excluded-test',
    reason: "Test and fixture code isn't sent to AI.",
  },
  // The outcome of a possible secret, but the reason claims only what the tool knows (#281).
  longLine: {
    outcome: 'possible-secret',
    reason: 'A line around it is too long to check for secrets, so it was left out.',
  },
  possibleSecret: {
    outcome: 'possible-secret',
    reason:
      'The code around this line looks like it may contain a secret, so it was left out rather than redacted.',
  },
  limit: {
    outcome: 'not-sent-limit',
    reason: `At most ${MAX_FINDINGS_PER_RULE} findings of one rule are sent, spread across files.`,
  },
  sent: SENT,
} as const satisfies Record<string, Eligibility>

const SECURITY: Eligibility = {
  outcome: 'excluded-security',
  reason: "Anything that looks like a secret is left out, so this rule's findings aren't sent.",
}

/** Whether a rule's findings may be sent at all; every such rule has an area. */
export const isSentRule = (ruleId: string): ruleId is keyof typeof AREAS =>
  Object.hasOwn(AREAS, ruleId)

/** What a rule's findings get before their file and lines are looked at. */
export const ruleEligibility = (ruleId: string): Eligibility => {
  if (ruleId === SECRETS_RULE) return SECURITY
  return isSentRule(ruleId) ? SENT : DETERMINISTIC
}

/** Every rule's outcome, for the page. */
export const RULE_ELIGIBILITY = Object.fromEntries(
  Object.keys(RISK_RULES).map((ruleId) => [ruleId, ruleEligibility(ruleId)]),
) as Readonly<Record<RiskRuleId, Eligibility>>

/** Why a sendable rule's finding stays out because of its file; null when the file may be sent. */
export const fileEligibility = (filename: string, secretFiles: Set<string>): Eligibility | null => {
  if (secretFiles.has(filename)) return FINDING_ELIGIBILITY.secretsFile
  if (isTestCode(filename)) return FINDING_ELIGIBILITY.test
  return isListed({ filename }) ? null : FINDING_ELIGIBILITY.excludedPath
}
