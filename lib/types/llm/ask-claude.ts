/** What happens to a finding in "Ask Claude" (S7-T1). */
export const ASK_CLAUDE_OUTCOMES = [
  'sent',
  'excluded-security',
  'deterministic',
  'excluded-file',
  'excluded-test',
  'line-not-found',
  'possible-secret',
  'not-sent-limit',
] as const
export type AskClaudeOutcome = (typeof ASK_CLAUDE_OUTCOMES)[number]

/** Why no prompt is offered. */
export const ASK_CLAUDE_REASONS = ['private-repo', 'nothing-eligible', 'too-large'] as const
export type AskClaudeReason = (typeof ASK_CLAUDE_REASONS)[number]

/** An outcome with the sentence the page shows for it. */
export interface Eligibility {
  outcome: AskClaudeOutcome
  reason: string
}

/** One finding's outcome, by the finding's id in the analysis. */
export interface FindingEligibility extends Eligibility {
  id: string
}

/** The PR's own text, as GitHub's `pulls.get` returns it. */
export interface PullText {
  title: string
  body: string | null
}

/** A built prompt's size: UTF-8 bytes for the limit, characters for the link. */
export interface PromptSize {
  promptBytes: number
  promptChars: number
}

/** A prompt ready to copy, or the reason there is none; both list each finding's outcome. */
export type AskClaude =
  | (PromptSize & { prompt: string; findings: FindingEligibility[] })
  | (Partial<PromptSize> & { reason: AskClaudeReason; findings: FindingEligibility[] })

/**
 * What the analysis response says about "Ask Claude": no prompt text and no code. The size is
 * present when a prompt was built, so also when it's too large.
 */
export interface AskClaudePreview extends Partial<PromptSize> {
  available: boolean
  reason?: AskClaudeReason
  findings: FindingEligibility[]
}

/** GET /api/pr/ask-claude's answer: the prompt to copy, its size and its version (S7-T3). */
export interface AskClaudePromptResponse extends PromptSize {
  prompt: string
  promptVersion: string
}

/** Why the route builds no prompt. */
export interface AskClaudeRefusal {
  reason: AskClaudeReason
}

/** The route's 400 body when there's no prompt: the sentence to show, and the reason. */
export interface AskClaudeRefusalBody extends AskClaudeRefusal {
  error: string
}
