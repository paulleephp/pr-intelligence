// One message per PR (S7.2-T19; the user, 2026-12-24), built by lib/llm/request.ts as "Ask
// Claude" builds it, but capped per area at the eval's MAX_FINDINGS_PER_AREA, not per rule.

import { WHOLE_PATCH_LIMIT } from '@/lib/llm/constants'
import { buildRequest, groupBy } from '@/lib/llm/request'
import type { MarkedFinding, PrFile, PrRequest } from '@/lib/types/llm/message'
import type { EvalCase } from './cases'
import { MAX_FINDINGS_PER_AREA } from './constants'

/** One call: the PR's request, the cases it sends and the ones the cap left out. */
export interface PrBatch {
  pr: string
  source: string
  request: PrRequest
  /** Whether the request carries the PR's whole patch instead of snippets. */
  wholePatch: boolean
  sent: EvalCase[]
  omitted: EvalCase[]
}

const toMarked = ({ input, excerpt }: EvalCase): MarkedFinding => ({
  item: input.finding,
  area: input.area,
  excerpt,
  capKey: input.area,
})

const toBatch = (
  cases: EvalCase[],
  prFiles: Map<string, PrFile[]>,
  wholePatchLimit: number,
): PrBatch => {
  const marked = new Map(cases.map((c) => [toMarked(c), c]))
  const caseOf = (m: MarkedFinding): EvalCase => {
    const evalCase = marked.get(m)
    if (!evalCase) throw new Error(`No eval case for the finding ${m.item.id}`)

    return evalCase
  }

  const built = buildRequest(
    cases[0].input.pr,
    [...marked.keys()],
    prFiles.get(cases[0].metadata.source),
    {
      cap: MAX_FINDINGS_PER_AREA,
      wholePatchLimit,
    },
  )
  return {
    pr: cases[0].metadata.pr,
    source: cases[0].metadata.source,
    request: built.request,
    wholePatch: built.wholePatch,
    sent: built.sent.map(caseOf),
    omitted: built.omitted.map(caseOf),
  }
}

/**
 * The cases as one batch per PR, in order of each PR's first case; `prFiles` by PR URL. A PR
 * whose patches add up to at most `wholePatchLimit` characters goes whole.
 */
export const toPrBatches = (
  cases: EvalCase[],
  prFiles: Map<string, PrFile[]> = new Map(),
  wholePatchLimit = WHOLE_PATCH_LIMIT,
): PrBatch[] =>
  groupBy(cases, (c) => c.metadata.pr).map((pr) => toBatch(pr, prFiles, wholePatchLimit))
