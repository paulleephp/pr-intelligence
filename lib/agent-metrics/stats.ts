import type { Distribution, TokenCounts } from '../types/agent-metrics/metrics'
import { P90 } from './constants'

/** Median, p90 (nearest rank) and mean; all null for an empty list. */
export const distribution = (values: number[]): Distribution => {
  if (values.length === 0) return { median: null, p90: null, mean: null }
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median =
    sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
  const p90 = sorted[Math.ceil(P90 * sorted.length) - 1]
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
  return { median, p90, mean }
}

export const emptyTokens = (): TokenCounts => ({
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  thinking: 0,
})

export const addTokens = (total: TokenCounts, add: TokenCounts): TokenCounts => ({
  input: total.input + add.input,
  output: total.output + add.output,
  cacheRead: total.cacheRead + add.cacheRead,
  cacheWrite: total.cacheWrite + add.cacheWrite,
  thinking: total.thinking + add.thinking,
})
