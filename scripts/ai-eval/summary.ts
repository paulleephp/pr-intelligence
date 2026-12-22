import type { PrResult } from './types'

/** S7-T1's send and copy caps, in UTF-8 bytes (SPRINT7.md "What is sent"). */
const SEND_LIMIT_BYTES = 10_000
const COPY_LIMIT_BYTES = 30_000

type Tally = { findings: number; candidates: number; eligible: number }
type RepoTally = Tally & { prs: number; prsWithEligible: number }

const median = (values: number[]): number => {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

const findingCount = (result: PrResult): number => sum(Object.values(result.findingsByRule))

const eligibleCount = (result: PrResult): number =>
  result.candidates.filter((candidate) => candidate.eligible).length

const eligibleOutsideTests = (result: PrResult): number =>
  result.candidates.filter((candidate) => candidate.eligible && !candidate.inTestFile).length

const byRepo = (results: PrResult[]): Record<string, RepoTally> => {
  const repos: Record<string, RepoTally> = {}
  for (const result of results) {
    repos[result.repo] ??= { prs: 0, prsWithEligible: 0, findings: 0, candidates: 0, eligible: 0 }
    const tally = repos[result.repo]
    tally.prs++
    tally.findings += findingCount(result)
    tally.candidates += result.candidates.length
    tally.eligible += eligibleCount(result)
    if (eligibleCount(result) > 0) tally.prsWithEligible++
  }
  return repos
}

const byRule = (results: PrResult[]): Record<string, Tally> => {
  const rules: Record<string, Tally> = {}
  const tallyOf = (ruleId: string): Tally => {
    rules[ruleId] ??= { findings: 0, candidates: 0, eligible: 0 }
    return rules[ruleId]
  }
  for (const result of results) {
    for (const [ruleId, count] of Object.entries(result.findingsByRule)) {
      tallyOf(ruleId).findings += count
    }
    for (const { ruleId, eligible } of result.candidates) {
      tallyOf(ruleId).candidates++
      if (eligible) tallyOf(ruleId).eligible++
    }
  }
  return rules
}

const exclusions = (results: PrResult[]): Record<string, number> => {
  const counts: Record<string, number> = {}
  for (const { exclusion } of results.flatMap((result) => result.candidates)) {
    if (exclusion) counts[exclusion] = (counts[exclusion] ?? 0) + 1
  }
  return counts
}

/** Part 1's numbers: totals, per repo and per rule, the share of PRs and payload sizes. */
export const summarize = (results: PrResult[]) => {
  const withEligible = results.filter((result) => eligibleCount(result) > 0)
  const sizes = withEligible.map((result) => result.payloadBytes)
  return {
    prs: results.length,
    findings: sum(results.map(findingCount)),
    candidates: sum(results.map((result) => result.candidates.length)),
    eligible: sum(results.map(eligibleCount)),
    eligibleOutsideTests: sum(results.map(eligibleOutsideTests)),
    prsWithCandidate: results.filter((result) => result.candidates.length > 0).length,
    prsWithEligible: withEligible.length,
    shareWithEligible: results.length ? withEligible.length / results.length : 0,
    prsWithEligibleOutsideTests: results.filter((result) => eligibleOutsideTests(result) > 0)
      .length,
    payloadBytes: {
      note: 'Over the PRs with at least one eligible finding.',
      median: median(sizes),
      max: Math.max(0, ...sizes),
      overSendLimit: sizes.filter((size) => size > SEND_LIMIT_BYTES).length,
      overCopyLimit: sizes.filter((size) => size > COPY_LIMIT_BYTES).length,
    },
    exclusions: exclusions(results),
    byRepo: byRepo(results),
    byRule: byRule(results),
  }
}
