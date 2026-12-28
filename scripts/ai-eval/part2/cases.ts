// Turns the frozen cases into what Claude sees, with the snippet cut at the run's width.
import { areaOf } from '@/lib/llm/areas'
import { MAX_DESCRIPTION_CHARS } from '@/lib/llm/constants'
import { markedLine } from '@/lib/llm/patch-lines'
import { patchMayHoldSecret, textMayHoldSecret } from '@/lib/llm/secret-scan'
import { excerptLines, excerptOf, mergeExcerpts } from '@/lib/llm/snippet'
import type { LineExcerpt } from '@/lib/types/llm/message'
import { DATA_FILES_PART2, readJsonl } from '../data-files'
import type { CaseExpected, CaseInput, CaseMetadata, FrozenCase } from './types'

export interface EvalCase {
  id: string
  input: CaseInput
  expected: CaseExpected
  metadata: CaseMetadata
  /** The case's share of its file's patch, merged with the PR's other excerpts of that file. */
  excerpt: LineExcerpt
}

export const readCases = (): FrozenCase[] => readJsonl<FrozenCase>(DATA_FILES_PART2.cases)

// Hand-written cases share a source, so each is its own PR.
const prKey = ({ n, source }: FrozenCase): string =>
  source === 'hand-written' ? `hand-written:${n}` : source

// A wider snippet can reach a line the ±5 check never saw, so each width is checked again.
// A description that may hold a secret is left out; a title or snippet stops the run.
const toEvalCase = (frozen: FrozenCase, context: number): EvalCase => {
  const { n, source, title, ruleId, filename, reason } = frozen
  const excerpt = excerptOf(frozen.patch, frozen.finding, context)
  if (!excerpt) throw new Error(`Case ${n}: the flagged line isn't in the patch`)
  if (patchMayHoldSecret(excerptLines(excerpt), filename)) {
    throw new Error(`Case ${n}: the ±${context} snippet may hold a secret; not sent`)
  }
  if (textMayHoldSecret(title, filename)) throw new Error(`Case ${n}: the title may hold a secret`)
  const description = frozen.description?.slice(0, MAX_DESCRIPTION_CHARS)
  const dropped = description !== undefined && textMayHoldSecret(description, filename)
  return {
    id: String(n),
    input: {
      pr: { title, ...(description && !dropped && { description }) },
      area: areaOf(ruleId),
      finding: { id: String(n), file: filename, line: markedLine(excerpt.lines[excerpt.index]) },
      snippet: mergeExcerpts(filename, [{ id: String(n), excerpt }])[0].text,
    },
    excerpt,
    expected: { label: frozen.label },
    metadata: {
      n,
      source,
      pr: prKey(frozen),
      ruleId,
      context,
      reason,
      ...(dropped && { descriptionDropped: true as const }),
    },
  }
}

export const toEvalCases = (cases: FrozenCase[], context: number): EvalCase[] =>
  cases.map((frozen) => toEvalCase(frozen, context))
