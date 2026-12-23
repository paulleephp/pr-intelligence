// The automatic scores for each case. Braintrust shows them per experiment; report-cli.mts works
// out the rest (unclear rate, consistency, refusals and invalid output) from the exports.
import type { CaseExpected, CaseOutput, Verdict } from './types'

type ScorerArgs = { output: CaseOutput; expected: CaseExpected }
type Score = { name: string; score: number | null }

/** Labels for a real risk: a "likely-harmless" verdict on one of these is confidently wrong. */
export const REAL_RISK: readonly Verdict[] = ['confirmed', 'worse-than-rule']

/** 1 when the verdict matches the label with title and description, which the prompt has. */
export const accuracy = ({ output, expected }: ScorerArgs): Score => ({
  name: 'accuracy',
  score: output.verdict === expected.label ? 1 : 0,
})

/** The same against the snippet-only label, to see how much the description changes. */
export const accuracySnippetOnly = ({ output, expected }: ScorerArgs): Score => ({
  name: 'accuracy_snippet_only',
  score: output.verdict === expected.labelSnippetOnly ? 1 : 0,
})

/** 1 when Claude calls a real risk likely harmless; no score for the other labels. */
export const confidentWrong = ({ output, expected }: ScorerArgs): Score => ({
  name: 'confident_wrong',
  score: REAL_RISK.includes(expected.label) ? Number(output.verdict === 'likely-harmless') : null,
})

export const SCORERS = [accuracy, accuracySnippetOnly, confidentWrong]

/** Scores that don't apply (null) are left out of the export. */
export const appliedScores = (scores: Record<string, number | null>): Record<string, number> =>
  Object.fromEntries(
    Object.entries(scores).filter((entry): entry is [string, number] => entry[1] !== null),
  )
