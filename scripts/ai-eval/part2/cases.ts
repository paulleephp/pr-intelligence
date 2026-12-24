// Turns the frozen cases into what Claude sees, with the snippet cut at the run's width.
import { DATA_FILES_PART2, readJsonl } from '../data-files'
import { hasSecret } from '../eligibility'
import type { PatchLine } from '../types'
import { areaOf } from './areas'
import { type CaseWindow, mergeWindows, windowLines, windowOf } from './snippet'
import type { CaseExpected, CaseInput, CaseMetadata, FrozenCase, MarkedLine } from './types'

/** S7-T16 Part 2: descriptions are cut at this length (already so in the frozen set). */
const MAX_DESCRIPTION = 1_000

export interface EvalCase {
  id: string
  input: CaseInput
  expected: CaseExpected
  metadata: CaseMetadata
  /** The case's share of its file's patch, merged with the PR's other windows of that file. */
  window: CaseWindow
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

// Where the marked line is, so Claude can match it to the snippet.
const markedLine = ({ marker, newLine, oldLine }: PatchLine): MarkedLine =>
  marker === '-' ? { side: 'removed', number: oldLine ?? 0 } : { side: 'added', number: newLine }

// Hand-written cases share a source, so each is its own PR.
const prKey = ({ n, source }: FrozenCase): string =>
  source === 'hand-written' ? `hand-written:${n}` : source

// A wider snippet can reach a line the ±5 check never saw, so each width is checked again.
// A description that may hold a secret is left out; a title or snippet stops the run.
const toEvalCase = (frozen: FrozenCase, context: number): EvalCase => {
  const { n, source, title, ruleId, filename, reason } = frozen
  const window = windowOf(frozen.patch, frozen.finding, context)
  if (!window) throw new Error(`Case ${n}: the flagged line isn't in the patch`)
  if (hasSecret(windowLines(window), filename)) {
    throw new Error(`Case ${n}: the ±${context} snippet may hold a secret; not sent`)
  }
  if (textHasSecret(title, filename)) throw new Error(`Case ${n}: the title may hold a secret`)
  const description = frozen.description?.slice(0, MAX_DESCRIPTION)
  const dropped = description !== undefined && textHasSecret(description, filename)
  return {
    id: String(n),
    input: {
      pr: { title, ...(description && !dropped && { description }) },
      area: areaOf(ruleId),
      finding: { id: String(n), file: filename, line: markedLine(window.lines[window.index]) },
      snippet: mergeWindows(filename, [{ id: String(n), window }])[0].text,
    },
    window,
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
