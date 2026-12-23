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
}

/** Claude's answer for one case. */
export interface CaseOutput {
  verdict: Verdict | NoVerdict
  explanation: string
  stopReason: string | null
  /** The model that answered: differs from the one asked when a fallback ran. */
  servedBy: string
  inputTokens: number
  outputTokens: number
}

/** One line of a run's export (data/part2-run<k>.jsonl). */
export interface RunRecord extends CaseOutput {
  n: number
  source: string
  ruleId: string
  context: number
  label: Verdict
  labelSnippetOnly: Verdict
  scores: Record<string, number | null>
}
