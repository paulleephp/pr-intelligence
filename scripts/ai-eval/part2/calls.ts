// One `claude -p` call answers every sent case of a PR (S7.2-T19), so each case's record carries
// the call's usage. Totals and per-PR figures count each call once.
import type { CaseOutput, RunRecord } from './types'

/** The answered records, one per call: the first case of each PR. */
export const oncePerCall = (records: RunRecord[]): (RunRecord & CaseOutput)[] => {
  const seen = new Set<string>()
  return records.filter((r): r is RunRecord & CaseOutput => {
    if (!('servedBy' in r) || seen.has(r.call)) return false
    seen.add(r.call)
    return true
  })
}
