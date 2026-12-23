// Turns the frozen cases into what Claude sees, with the snippet cut at the run's width.
import { DATA_FILES_PART2, readJsonl } from '../data-files'
import { hasSecret } from '../eligibility'
import { cutSnippet, toPatchLines } from '../snippet'
import type { CaseExpected, CaseInput, CaseMetadata, FrozenCase } from './types'

/** S7-T16 Part 2: descriptions longer than this were cut when the set was frozen. */
const MAX_DESCRIPTION = 1_000

export interface EvalCase {
  id: string
  input: CaseInput
  expected: CaseExpected
  metadata: CaseMetadata
}

export const readCases = (): FrozenCase[] => readJsonl<FrozenCase>(DATA_FILES_PART2.cases)

// A wider snippet can reach a line the ±5 check never saw, so each width is checked again.
const toEvalCase = (frozen: FrozenCase, context: number): EvalCase => {
  const lines = cutSnippet(toPatchLines(frozen.patch), frozen.finding, context)
  if (!lines) throw new Error(`Case ${frozen.n}: the flagged line isn't in the patch`)
  if (hasSecret(lines, frozen.filename)) {
    throw new Error(`Case ${frozen.n}: the ±${context} snippet may hold a secret; not sent`)
  }
  if ((frozen.description?.length ?? 0) > MAX_DESCRIPTION) {
    throw new Error(`Case ${frozen.n}: the description is over ${MAX_DESCRIPTION} characters`)
  }
  const { n, source, title, description, ruleId, condition, filename, reason } = frozen
  return {
    id: String(n),
    input: {
      title,
      ...(description && { description }),
      ruleId,
      condition,
      filename,
      snippet: lines.map((line) => line.text).join('\n'),
    },
    expected: { label: frozen.label, labelSnippetOnly: frozen.labelSnippetOnly },
    metadata: { n, source, context, reason },
  }
}

export const toEvalCases = (cases: FrozenCase[], context: number): EvalCase[] =>
  cases.map((frozen) => toEvalCase(frozen, context))
