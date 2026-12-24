import type { AuthCheckChange } from '@/types/diff/pattern'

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

/** Where the flagged line is (S7.2-T19): only what locates it; the rule and file are the case's. */
export interface FrozenFinding {
  /** The flagged line, trimmed. */
  evidence: string
  /** R002 only: whether the check was removed or changed. */
  change?: AuthCheckChange
  /** The line in the new file, for an added line. */
  line?: number
  /** The line in the old file, for a removed line. */
  oldLine?: number
}

/** One frozen case (data/part2-cases.jsonl): a finding, its file's patch and both labels. */
export interface FrozenCase {
  n: number
  /** The PR's URL, or "hand-written". */
  source: string
  mergeCommitSha?: string
  handWrittenId?: string
  ruleId: string
  filename: string
  finding: FrozenFinding
  patch: string
  title: string
  /** Cut at 1,000 characters and secret-scanned when the set was frozen; absent when empty. */
  description?: string
  descriptionHandWritten?: boolean
  /** The label with the title and description, which the prompt includes. */
  label: Verdict
  /** The label from the snippet alone; not scored since S7.2-T19, kept for what replaces it. */
  labelSnippetOnly: Verdict
  reason: string
}

/** The PR's own text, as its author wrote it. */
export interface PrText {
  title: string
  /** Cut at 1,000 characters; absent when empty or when it may hold a secret. */
  description?: string
}

/** The marked line: "removed" counts in the old file, "added" in the new one. */
export interface MarkedLine {
  side: 'removed' | 'added'
  number: number
}

/** One finding in the request: where it is, with no claim of ours (S7.2-T19). */
export interface FindingItem {
  /** The case number, which the answer echoes and the snippet's gutter shows. */
  id: string
  file: string
  line: MarkedLine
}

/** Diff lines of one file as Claude reads them, @@ headers kept. */
export interface Snippet {
  file: string
  text: string
}

/** One of the PR's JS/TS files in the request's file list. */
export interface ChangedFileEntry {
  file: string
  additions: number
  deletions: number
}

/** The findings of one area, at most MAX_FINDINGS_PER_AREA, spread across files. */
export interface AreaGroup {
  area: string
  findings: FindingItem[]
  /** How many of the area's findings the cap left out; absent when none. */
  omittedFindings?: number
}

/** The JSON Claude gets for one PR (the user's schema, 2026-12-24). */
export interface PrRequest {
  pr: PrText
  areas: AreaGroup[]
  /** Present when `snippets` holds every listed file's whole patch (whole-patch.ts). */
  wholePatch?: true
  /** The findings' files, their windows merged, flagged lines tagged "[id]" in the gutter. */
  snippets: Snippet[]
  /** The PR's JS/TS files with their counts; absent for a hand-written case. */
  changedFiles?: ChangedFileEntry[]
  /** Context only: added lines in other files that match our auth patterns; absent when none. */
  otherFiles?: Snippet[]
}

/** One case as its Braintrust row shows it: the PR's text, its area, its finding and window. */
export interface CaseInput {
  pr: PrText
  area: string
  finding: FindingItem
  /** The case's own window, as the merged snippet would show it alone. */
  snippet: string
}

export interface CaseExpected {
  label: Verdict
}

export interface CaseMetadata {
  n: number
  source: string
  /** Which PR the case belongs to: its URL, or one key per hand-written case. */
  pr: string
  ruleId: string
  context: number
  reason: string
  /** Present when the description was left out because it may hold a secret. */
  descriptionDropped?: true
}

/** Claude's answer for one case. Keys with nothing to say are left out. */
export interface CaseOutput extends CallUsage {
  verdict: Verdict | NoVerdict
  explanation?: string
}

/** One answer from the response, before it's scored. */
export interface Answer {
  verdict: Verdict | NoVerdict
  explanation?: string
}

/**
 * What one `claude -p` call for a PR used. Every case of the PR carries it, with `call`, so
 * totals count each call once.
 */
export interface CallUsage {
  /** The PR the call was for (CaseMetadata.pr). */
  call: string
  stopReason?: string
  /** The model that answered. */
  servedBy: string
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
  /** EVAL_PROMPT_VERSION when it was answered; absent in records written before prompt 6. */
  promptVersion?: string
  /** Present when the PR's whole patch was sent instead of snippets. */
  wholePatch?: true
  label: Verdict
  /** Only the scores that apply: confident_wrong is absent unless the label is a real risk. */
  scores: Record<string, number>
}

/** One line of data/part2-ratings-run<k>.jsonl; a case the user didn't rate has no line. */
export interface RatingRecord {
  n: number
  rating: Rating
}

export const RATINGS = ['useful', 'partly-useful', 'obvious', 'wrong'] as const
export type Rating = (typeof RATINGS)[number]
