// What happens to each finding in "Ask Claude", and the sentence the page shows for it (S7-T1;
// the user, 2026-12-28). The sentences are D33's (#280): they claim only what the tool does, and
// the visitor, not us, sends the prompt.
import { RISK_RULES, type RiskRuleId } from '@/lib/diff/util/risk-scoring'
import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { Eligibility } from '@/lib/types/llm/ask-claude'
import { AREAS } from './areas'
import { MAX_FINDINGS_PER_RULE } from './constants'

/** The secrets rule: its findings are never sent, and its files send nothing. */
export const SECRETS_RULE: RiskRuleId = RULE_IDS.SECRET

/** Each outcome with its sentence, by what led to it. */
export const OUTCOMES = {
  // By the rule alone.
  secretsRule: {
    outcome: 'excluded-security',
    reason: "Anything that looks like a secret is left out, so this rule's findings aren't sent.",
  },
  noLine: {
    outcome: 'deterministic',
    reason: 'Decided by the rule alone: it has no line of code to send.',
  },
  // By the finding's file.
  secretsFile: {
    outcome: 'excluded-file',
    reason: `This file has an ${SECRETS_RULE} finding, so nothing from it is sent.`,
  },
  test: {
    outcome: 'excluded-test',
    reason: "Test and fixture code isn't sent to AI.",
  },
  neverSentPath: {
    outcome: 'excluded-file',
    reason: 'Config, environment and migration files are never sent.',
  },
  // By the code around the finding's line.
  // Its own outcome, apart from the file exclusions (the user, 2026-12-28).
  notInPatch: {
    outcome: 'line-not-found',
    reason: "We couldn't find its line in the patch GitHub sent.",
  },
  // A possible secret's outcome, but the reason claims only what the tool knows (#281).
  longLine: {
    outcome: 'possible-secret',
    reason: 'A line around it is too long to check for secrets, so it was left out.',
  },
  possibleSecret: {
    outcome: 'possible-secret',
    reason:
      'The code around this line looks like it may contain a secret, so it was left out rather than redacted.',
  },
  // By the cap, or none of the above.
  limit: {
    outcome: 'not-sent-limit',
    reason: `At most ${MAX_FINDINGS_PER_RULE} findings of one rule are sent, spread across files.`,
  },
  sent: {
    outcome: 'sent',
    reason: 'Goes in the prompt for Claude.',
  },
} as const satisfies Record<string, Eligibility>

/**
 * Whether a rule's findings may be sent, file and code permitting. A rule may be sent exactly
 * when it has an area to name in the message (areas.ts), so adding one there opens it.
 */
export const mayBeSent = (ruleId: string): ruleId is keyof typeof AREAS =>
  Object.hasOwn(AREAS, ruleId)

/** A rule's outcome before its findings' files and lines are looked at. */
export const outcomeForRule = (ruleId: string): Eligibility => {
  if (ruleId === SECRETS_RULE) return OUTCOMES.secretsRule

  return mayBeSent(ruleId) ? OUTCOMES.sent : OUTCOMES.noLine
}

/** Every rule's outcome, for the page. */
type RuleOutcomes = Readonly<Record<RiskRuleId, Eligibility>>
const ruleOutcomeEntries = Object.keys(RISK_RULES).map((ruleId) => [ruleId, outcomeForRule(ruleId)])
export const RULE_OUTCOMES = Object.fromEntries(ruleOutcomeEntries) as RuleOutcomes
