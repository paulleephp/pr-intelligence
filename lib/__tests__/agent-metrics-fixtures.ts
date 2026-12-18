/** Shared in-memory builders for the agent-metrics tests (E2, #182). Nothing is read from disk. */
import type { AgentResponse, TokenCounts, TranscriptRecord } from '../types/agent-metrics/metrics'

export const T0 = Date.parse('2026-12-18T10:00:00.000Z')

export const tokens = (overrides: Partial<TokenCounts> = {}): TokenCounts => ({
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  thinking: 0,
  ...overrides,
})

/** A user, assistant or system record at T0 + `seconds`. */
export const record = (
  type: string,
  seconds: number | null,
  overrides: Partial<TranscriptRecord> = {},
): TranscriptRecord => ({
  type,
  timestamp: seconds === null ? null : T0 + seconds * 1000,
  ...overrides,
})

/** One line of a model response, with usage. */
export const assistantLine = (
  requestId: string,
  seconds: number,
  usage: Partial<TokenCounts> = {},
  overrides: Partial<TranscriptRecord> = {},
): TranscriptRecord =>
  record('assistant', seconds, {
    requestId,
    model: 'claude-opus-5-5',
    gitBranch: 'sprint-7-t9',
    tokens: tokens(usage),
    ...overrides,
  })

export const response = (overrides: Partial<AgentResponse> = {}): AgentResponse => ({
  requestId: 'req-1',
  agent: 'boba',
  branch: 'sprint-7-t9',
  model: 'claude-opus-5-5',
  requestedAt: T0,
  start: T0 + 1000,
  end: T0 + 2000,
  latencyMs: 2000,
  tokens: tokens({ output: 100 }),
  sidechain: false,
  ...overrides,
})
