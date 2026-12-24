import type { Pattern } from '@/types/diff/pattern'

/** The four verdicts, as the labels in the case file spell them. */
export const VERDICTS = [
  'confirmed',
  'likely-harmless',
  'worse-than-rule',
  'unclear-from-diff',
] as const
export type Verdict = (typeof VERDICTS)[number]

/** What the run records when there is no verdict: declined, unreadable, or the call failed. */
export type NoVerdict = 'refusal' | 'invalid' | 'error'

/** One frozen case (data/part2-cases.jsonl): a finding, its file's patch and both labels. */
export interface FrozenCase {
  n: number
  /** The PR's URL, or "hand-written". */
  source: string
  mergeCommitSha?: string
  handWrittenId?: string
  ruleId: string
  condition: string
  filename: string
  line?: number
  finding: Pattern
  patch: string
  title: string
  /** Cut at 1,000 characters and secret-scanned when the set was frozen; absent when empty. */
  description?: string
  descriptionHandWritten?: boolean
  /** The label with the title and description, which the prompt includes. */
  label: Verdict
  /** The label from the snippet alone. */
  labelSnippetOnly: Verdict
  reason: string
}

/** What Claude sees for one case. */
export interface CaseInput {
  title: string
  description?: string
  ruleId: string
  condition: string
  filename: string
  snippet: string
}

export interface CaseExpected {
  label: Verdict
  labelSnippetOnly: Verdict
}

export interface CaseMetadata {
  n: number
  source: string
  context: number
  reason: string
  /** Present when the description was left out because it may hold a secret. */
  descriptionDropped?: true
}

/** Claude's answer for one case. Keys with nothing to say are left out. */
export interface CaseOutput {
  verdict: Verdict | NoVerdict
  explanation?: string
  stopReason?: string
  /** The model that answered. */
  servedBy: string
  /** Present when a fallback model answered after a decline. */
  fallback?: true
  /** Input tokens not read from or written to the cache. */
  inputTokens: number
  cacheCreationInputTokens: number
  cacheReadInputTokens: number
  outputTokens: number
  /** Claude Code's total_cost_usd for the call. */
  costUsd: number
  /** The call's wall-clock time, retries included. */
  durationMs: number
}

/** The record for a case whose request failed: no answer, so no tokens or timing. */
export interface FailedCase {
  verdict: 'error'
  explanation: string
}

/** One line of a run's export (data/part2-run<k>.jsonl). */
export type RunRecord = RecordBase & (CaseOutput | FailedCase)

interface RecordBase {
  n: number
  source: string
  ruleId: string
  context: number
  label: Verdict
  labelSnippetOnly: Verdict
  /** Only the scores that apply: confident_wrong is absent unless the label is a real risk. */
  scores: Record<string, number>
}

/** One line of data/part2-ratings-run<k>.jsonl; a case the user didn't rate has no line. */
export interface RatingRecord {
  n: number
  rating: Rating
}

export const RATINGS = ['useful', 'obvious', 'wrong'] as const
export type Rating = (typeof RATINGS)[number]
