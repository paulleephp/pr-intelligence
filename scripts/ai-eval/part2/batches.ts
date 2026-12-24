// One message per PR (S7.2-T19; the user, 2026-12-24): the PR's findings as JSON, grouped by
// area, at most MAX_FINDINGS_PER_AREA each. Every finding needs the same care, so the cap spreads
// across files: the first finding of each file in turn, then the second, and so on. Findings past
// the cap aren't sent or scored; the area says how many were left out.
import type { EvalCase } from './cases'
import { MAX_FINDINGS_PER_AREA } from './constants'
import type { AreaGroup, PrRequest } from './types'

/** One call: the PR's request, the cases it sends and the ones the cap left out. */
export interface PrBatch {
  pr: string
  source: string
  request: PrRequest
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

const toBatch = (cases: EvalCase[]): PrBatch => {
  const areas = groupBy(cases, (c) => c.input.area).map(toAreaGroup)
  const sent = areas.flatMap((area) => area.sent)
  return {
    pr: cases[0].metadata.pr,
    source: cases[0].metadata.source,
    request: { pr: cases[0].input.pr, areas: areas.map((area) => area.group) },
    sent,
    omitted: cases.filter((c) => !sent.includes(c)),
  }
}

/** The cases as one batch per PR, in order of each PR's first case. */
export const toPrBatches = (cases: EvalCase[]): PrBatch[] =>
  groupBy(cases, (c) => c.metadata.pr).map(toBatch)
