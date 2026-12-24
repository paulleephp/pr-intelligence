// One message per PR (S7.2-T19; the user, 2026-12-24): the PR's findings as JSON, grouped by
// area, at most MAX_FINDINGS_PER_AREA each. Every finding needs the same care, so the cap spreads
// across files: the first finding of each file in turn, then the second, and so on. Findings past
// the cap aren't sent or scored; the area says how many were left out. The sent findings' windows
// are merged per file, and the PR's file list and other files' auth lines come along as context.
// A small PR sends its whole patch instead (whole-patch.ts).
import type { EvalCase } from './cases'
import { MAX_FINDINGS_PER_AREA } from './constants'
import { changedFileList, otherFileContext, type PrFile } from './other-files'
import { mergeWindows } from './snippet'
import type { AreaGroup, PrRequest, Snippet } from './types'
import { WHOLE_PATCH_LIMIT, wholePatch } from './whole-patch'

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

// Groups in order of first appearance, keeping each group's order.
const groupBy = <T>(items: T[], key: (item: T) => string): T[][] => {
  const groups = new Map<string, T[]>()
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item])
  return [...groups.values()]
}

// The first finding of each file, then the second of each, and so on.
const spreadAcrossFiles = (cases: EvalCase[]): EvalCase[] => {
  const files = groupBy(cases, (c) => c.input.finding.file)
  const longest = Math.max(...files.map((file) => file.length))
  return Array.from({ length: longest }, (_, round) =>
    files.flatMap((file) => file[round] ?? []),
  ).flat()
}

const toAreaGroup = (cases: EvalCase[]): { group: AreaGroup; sent: EvalCase[] } => {
  const spread = spreadAcrossFiles(cases)
  const sent = spread.slice(0, MAX_FINDINGS_PER_AREA)
  const omitted = spread.length - sent.length
  const group: AreaGroup = {
    area: cases[0].input.area,
    findings: sent.map((c) => c.input.finding),
    ...(omitted > 0 && { omittedFindings: omitted }),
  }
  return { group, sent }
}

// One snippet set per file with a sent finding, in order of the files' first finding.
const snippetsOf = (sent: EvalCase[]): Snippet[] =>
  groupBy(sent, (c) => c.input.finding.file).flatMap((cases) =>
    mergeWindows(
      cases[0].input.finding.file,
      cases.map((c) => ({ id: c.id, window: c.window })),
    ),
  )

const toBatch = (
  cases: EvalCase[],
  prFiles: Map<string, PrFile[]>,
  wholePatchLimit: number,
): PrBatch => {
  const areas = groupBy(cases, (c) => c.input.area).map(toAreaGroup)
  const sent = areas.flatMap((area) => area.sent)
  const files = prFiles.get(cases[0].metadata.source)
  const whole = wholePatch(sent, files, wholePatchLimit)
  // The whole patch already shows the other files' lines.
  const otherFiles =
    !whole && files && otherFileContext(files, new Set(sent.map((c) => c.input.finding.file)))
  const request: PrRequest = {
    pr: cases[0].input.pr,
    areas: areas.map((area) => area.group),
    ...(whole && { wholePatch: true as const }),
    snippets: whole ?? snippetsOf(sent),
    ...(files && { changedFiles: changedFileList(files) }),
    ...(otherFiles && otherFiles.length > 0 && { otherFiles }),
  }
  return {
    pr: cases[0].metadata.pr,
    source: cases[0].metadata.source,
    request,
    wholePatch: whole !== null,
    sent,
    omitted: cases.filter((c) => !sent.includes(c)),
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
