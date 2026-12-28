// One message per PR (S7.2-T19; the user, 2026-12-24): the PR's findings as JSON, grouped by
// area. Every finding needs the same care, so a cap spreads across files: the first finding of
// each file in turn, then the second, and so on. The eval caps each area, "Ask Claude" each rule
// (S7-T1). Findings past the cap aren't sent; their area says how many were left out. The sent
// findings' excerpts are merged per file, and the PR's file list and other files' auth lines come
// along as context. A small PR sends its whole patch instead (whole-patch.ts).
import type {
  AreaGroup,
  MarkedFinding,
  PrFile,
  PrRequest,
  PrText,
  Snippet,
} from '@/lib/types/llm/message'
import { WHOLE_PATCH_LIMIT } from './constants'
import { changedFileList, otherFileContext } from './other-files'
import { mergeExcerpts } from './snippet'
import { wholePatch } from './whole-patch'

/** The request, the findings it sends and the ones the cap left out. */
export interface BuiltRequest {
  request: PrRequest
  /** Whether the request carries the PR's whole patch instead of snippets. */
  wholePatch: boolean
  sent: MarkedFinding[]
  omitted: MarkedFinding[]
}

export interface RequestOptions {
  /** At most this many findings per `capKey`. */
  cap: number
  wholePatchLimit?: number
}

// Groups in order of first appearance, keeping each group's order.
export const groupBy = <T>(items: T[], key: (item: T) => string): T[][] => {
  const groups = new Map<string, T[]>()
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item])
  return [...groups.values()]
}

// The first finding of each file, then the second of each, and so on.
const spreadAcrossFiles = (marked: MarkedFinding[]): MarkedFinding[] => {
  const files = groupBy(marked, (m) => m.item.file)
  const longest = Math.max(...files.map((file) => file.length))
  const rounds = Array.from({ length: longest }, (_, round) =>
    files.flatMap((file) => file[round] ?? []),
  )
  return rounds.flat()
}

const toAreaGroup = (sent: MarkedFinding[], marked: MarkedFinding[]): AreaGroup => {
  const { area } = sent[0]
  const omitted = marked.filter((m) => m.area === area).length - sent.length
  return {
    area,
    findings: sent.map((m) => m.item),
    ...(omitted > 0 && { omittedFindings: omitted }),
  }
}

// One snippet set per file with a sent finding, in order of the files' first finding.
const snippetsOf = (sent: MarkedFinding[]): Snippet[] => {
  const byFile = groupBy(sent, (m) => m.item.file)
  return byFile.flatMap((marked) => {
    const excerpts = marked.map((m) => ({ id: m.item.id, excerpt: m.excerpt }))
    return mergeExcerpts(marked[0].item.file, excerpts)
  })
}

/** The PR's request; `files` is undefined for a hand-written eval case, which has none. */
export const buildRequest = (
  pr: PrText,
  marked: MarkedFinding[],
  files: PrFile[] | undefined,
  { cap, wholePatchLimit = WHOLE_PATCH_LIMIT }: RequestOptions,
): BuiltRequest => {
  const capGroups = groupBy(marked, (m) => m.capKey)
  const sent = capGroups.flatMap((group) => {
    const spread = spreadAcrossFiles(group)
    return spread.slice(0, cap)
  })
  const sentByArea = groupBy(sent, (m) => m.area)
  const areas = sentByArea.map((group) => toAreaGroup(group, marked))
  const whole = wholePatch(sent, files, wholePatchLimit)
  // The whole patch already shows the other files' lines.
  const sentFiles = new Set(sent.map((m) => m.item.file))
  const otherFiles = !whole && files && otherFileContext(files, sentFiles)
  const request: PrRequest = {
    pr,
    areas,
    ...(whole && { wholePatch: true as const }),
    snippets: whole ?? snippetsOf(sent),
    ...(files && { changedFiles: changedFileList(files) }),
    ...(otherFiles && otherFiles.length > 0 && { otherFiles }),
  }
  return {
    request,
    wholePatch: whole !== null,
    sent,
    omitted: marked.filter((m) => !sent.includes(m)),
  }
}
