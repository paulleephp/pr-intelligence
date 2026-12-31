// "Ask Claude" (S7-T1; the user, 2026-12-28): the prompt a visitor copies into their own Claude,
// built from the PR on our server, so every exclusion and the secret scan run before any code
// leaves it. Pure: GitHub's data in, the prompt or the reason there is none out.
import type { Pattern } from '@/lib/types/diff/pattern'
import type {
  AskClaude,
  AskClaudeMode,
  Eligibility,
  FindingEligibility,
  PullText,
} from '@/lib/types/llm/ask-claude'
import type { Decision } from '@/lib/types/llm/decide'
import type { MarkedFinding, PrRequest, PrText } from '@/lib/types/llm/message'
import type { ChangedFile, PRAggregate } from '@/lib/types/pr/metadata'
import { MAX_FINDINGS_PER_RULE, MAX_PROMPT_BYTES, SNIPPET_CONTEXT } from './constants'
import { decideFindings, filesWithSecretFindings, numberSendable } from './decide'
import { buildGeneralReview } from './general-review'
import { OUTCOMES } from './outcomes'
import { toPrText } from './pr-text'
import { type AnswerFormat, messageFor, PROMPT_VERSIONS } from './prompt'
import { buildRequest } from './request'

export { toPreview } from './preview'

// A person reads the answer in Claude, so it comes as plain text (prompt 7; the user, 2026-12-28).
const ANSWER_FORMAT: AnswerFormat = 'plain-text'

/** The version of the findings prompt "Ask Claude" builds. */
export const ASK_CLAUDE_PROMPT_VERSION = PROMPT_VERSIONS[ANSWER_FORMAT]

/** The version of the prompt a mode builds. */
export const promptVersionOf = (mode: AskClaudeMode): string =>
  mode === 'general-review' ? PROMPT_VERSIONS['general-review'] : ASK_CLAUDE_PROMPT_VERSION

const utf8 = new TextEncoder()

const findingId = ({ id, ruleId, filename }: Pattern): string => id ?? `${ruleId}:${filename}`

// A file with a secrets finding sends nothing, not even its name in the file list.
const filesToSend = (files: ChangedFile[], secretFiles: Set<string>): ChangedFile[] =>
  files.filter((file) => !secretFiles.has(file.filename))

// A held finding keeps its reason; a sendable one is sent, or left out by its rule's cap.
const outcomeOf = (
  decision: Decision,
  marked: MarkedFinding | undefined,
  sent: MarkedFinding[],
): Eligibility => {
  if (decision.kind === 'held') return decision.eligibility

  return marked && sent.includes(marked) ? OUTCOMES.sent : OUTCOMES.limit
}

const outcomesOf = (
  findings: Pattern[],
  decisions: Decision[],
  marked: Map<Pattern, MarkedFinding>,
  sent: MarkedFinding[],
): FindingEligibility[] =>
  findings.map((finding, index) => ({
    id: findingId(finding),
    ...outcomeOf(decisions[index], marked.get(finding), sent),
  }))

/**
 * The rules about the whole PR that fired, such as review size (R04): they count in the rule
 * counts, but no finding carries them (aggregator.ts).
 */
export const wholePrRuleIds = ({ ruleCounts, findings }: PRAggregate): string[] => {
  const ruleIdsWithFindings = new Set(findings.map(({ ruleId }) => ruleId))
  const wholePrRules = ruleCounts.filter(({ ruleId }) => !ruleIdsWithFindings.has(ruleId))
  return wholePrRules.map(({ ruleId }) => ruleId)
}

// A whole-PR rule has no line to send, so the preview lists it as decided by the rule alone,
// under its rule id (the user, 2026-12-29; S7-T1's "every rule in RISK_RULES").
const wholePrOutcomes = (ruleIds: readonly string[]): FindingEligibility[] =>
  ruleIds.map((ruleId) => ({ id: ruleId, ...OUTCOMES.noLine }))

// Over MAX_PROMPT_BYTES the findings prompt isn't offered, and nothing is trimmed to fit; only
// the general review fills up to the limit (general-review.ts).
const promptOrTooLarge = (request: PrRequest, findings: FindingEligibility[]): AskClaude => {
  const prompt = messageFor(request, { answerFormat: ANSWER_FORMAT, context: SNIPPET_CONTEXT })
  const size = { promptBytes: utf8.encode(prompt).length, promptChars: prompt.length }
  const mode = 'findings'
  if (size.promptBytes > MAX_PROMPT_BYTES) return { reason: 'too-large', ...size, mode, findings }

  return { prompt, ...size, mode, findings }
}

// With no finding to send, a general review of the PR's patches (S8-C18), when one can be sent.
const generalReviewOr = (
  pr: PrText,
  files: ChangedFile[],
  secretFiles: Set<string>,
  findings: FindingEligibility[],
  heldBack: boolean,
): AskClaude => {
  const review = buildGeneralReview(pr, files, secretFiles, heldBack)
  if (!review) return { reason: 'nothing-eligible', findings }

  return { ...review, findings }
}

/** The prompt for a PR, or why there is none, with each finding's outcome. */
export const buildAskClaude = (
  pull: PullText,
  files: ChangedFile[],
  findings: Pattern[],
  repoIsPrivate: boolean,
  wholePrRules: readonly string[] = [],
): AskClaude => {
  if (repoIsPrivate) return { reason: 'private-repo', findings: [] }

  const secretFiles = filesWithSecretFindings(findings)
  const decisions = decideFindings(findings, files, secretFiles)
  const marked = numberSendable(decisions)
  const pr = toPrText(pull)
  const sendableFiles = filesToSend(files, secretFiles)
  const { request, sent } = buildRequest(pr, [...marked.values()], sendableFiles, {
    cap: MAX_FINDINGS_PER_RULE,
  })
  const outcomes = [
    ...outcomesOf(findings, decisions, marked, sent),
    ...wholePrOutcomes(wholePrRules),
  ]
  if (sent.length === 0) {
    return generalReviewOr(pr, files, secretFiles, outcomes, findings.length > 0)
  }

  return promptOrTooLarge(request, outcomes)
}
