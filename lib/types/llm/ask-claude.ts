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

/**
 * Which prompt was built: one about the findings, or a general review of the PR's changes when
 * no finding can be sent (S8-C18; the user, 2026-12-30).
 */
export const ASK_CLAUDE_MODES = ['findings', 'general-review'] as const
export type AskClaudeMode = (typeof ASK_CLAUDE_MODES)[number]

/** Why a general review leaves a file's patch out; the prompt says it in these words. */
export const NOT_INCLUDED_REASONS = [
  'too large to fit',
  'may hold a secret',
  'no patch from GitHub',
] as const
export type NotIncludedReason = (typeof NOT_INCLUDED_REASONS)[number]

/** A file whose patch a general review left out, and why. */
export interface NotIncludedFile {
  file: string
  reason: NotIncludedReason
}

/** The prompt's mode, and for a general review the files it left out (absent when none). */
export interface PromptMode {
  mode: AskClaudeMode
  notIncluded?: NotIncludedFile[]
}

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

/**
 * A prompt ready to copy, or the reason there is none; both list each finding's outcome. The
 * mode is there whenever a prompt was built, so also when it's too large.
 */
export type AskClaude =
  | (PromptSize & PromptMode & { prompt: string; findings: FindingEligibility[] })
  | (Partial<PromptSize> &
      Partial<PromptMode> & { reason: AskClaudeReason; findings: FindingEligibility[] })

/**
 * What the analysis response says about "Ask Claude": no prompt text and no code. The size is
 * present when a prompt was built, so also when it's too large.
 */
export interface AskClaudePreview extends Partial<PromptSize>, Partial<PromptMode> {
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
