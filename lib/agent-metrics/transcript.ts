import type { TokenCounts, TranscriptRecord } from '../types/agent-metrics/metrics'

const num = (value: unknown): number => (typeof value === 'number' ? value : 0)
const str = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)
const obj = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}

const readTokens = (usage: Record<string, unknown>): TokenCounts => ({
  input: num(usage.input_tokens),
  output: num(usage.output_tokens),
  cacheRead: num(usage.cache_read_input_tokens),
  cacheWrite: num(usage.cache_creation_input_tokens),
  thinking: num(obj(usage.output_tokens_details).thinking_tokens),
})

const readTimestamp = (value: unknown): number | null => {
  const ms = typeof value === 'string' ? Date.parse(value) : Number.NaN
  return Number.isNaN(ms) ? null : ms
}

/**
 * Picks usage fields, timestamps and IDs out of one JSONL line and drops everything else, so no
 * prompt, code or key ever reaches the report. Returns null for a line that isn't JSON.
 */
export const parseTranscriptLine = (line: string): TranscriptRecord | null => {
  let raw: Record<string, unknown>
  try {
    raw = obj(JSON.parse(line))
  } catch {
    return null
  }
  const message = obj(raw.message)
  const usage = message.usage ? readTokens(obj(message.usage)) : undefined
  return {
    type: str(raw.type) ?? '',
    timestamp: readTimestamp(raw.timestamp),
    agentName: str(raw.agentName),
    gitBranch: str(raw.gitBranch),
    requestId: str(raw.requestId) ?? str(message.id),
    model: str(message.model),
    effort: str(raw.effort),
    tokens: usage,
  }
}
