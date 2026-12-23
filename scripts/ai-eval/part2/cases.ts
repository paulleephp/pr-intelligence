// Turns the frozen cases into what Claude sees, with the snippet cut at the run's width.
import { DATA_FILES_PART2, readJsonl } from '../data-files'
import { hasSecret } from '../eligibility'
import { cutSnippet, toPatchLines } from '../snippet'
import type { PatchLine } from '../types'
import type { CaseExpected, CaseInput, CaseMetadata, FrozenCase } from './types'

/** S7-T16 Part 2: descriptions are cut at this length (already so in the frozen set). */
const MAX_DESCRIPTION = 1_000

export interface EvalCase {
  id: string
  input: CaseInput
  expected: CaseExpected
  metadata: CaseMetadata
}

export const readCases = (): FrozenCase[] => readJsonl<FrozenCase>(DATA_FILES_PART2.cases)

/** The title and description go through the same detectors as the snippet, line by line. */
export const textHasSecret = (text: string, filename: string): boolean =>
  hasSecret(
    text
      .split('\n')
      .map((line): PatchLine => ({ text: `+${line}`, marker: '+', newLine: 0, hunk: 0 })),
    filename,
  )

// A wider snippet can reach a line the ±5 check never saw, so each width is checked again.
// A description that may hold a secret is left out; a title or snippet stops the run.
const toEvalCase = (frozen: FrozenCase, context: number): EvalCase => {
  const { n, source, title, ruleId, condition, filename, reason } = frozen
  const lines = cutSnippet(toPatchLines(frozen.patch), frozen.finding, context)
  if (!lines) throw new Error(`Case ${n}: the flagged line isn't in the patch`)
  if (hasSecret(lines, filename)) {
    throw new Error(`Case ${n}: the ±${context} snippet may hold a secret; not sent`)
  }
  if (textHasSecret(title, filename)) throw new Error(`Case ${n}: the title may hold a secret`)
  const description = frozen.description?.slice(0, MAX_DESCRIPTION)
  const dropped = description !== undefined && textHasSecret(description, filename)
  return {
    id: String(n),
    input: {
      title,
      ...(description && !dropped && { description }),
      ruleId,
      condition,
      filename,
      snippet: lines.map((line) => line.text).join('\n'),
    },
    expected: { label: frozen.label, labelSnippetOnly: frozen.labelSnippetOnly },
    metadata: { n, source, context, reason, ...(dropped && { descriptionDropped: true as const }) },
  }
}

export const toEvalCases = (cases: FrozenCase[], context: number): EvalCase[] =>
  cases.map((frozen) => toEvalCase(frozen, context))
