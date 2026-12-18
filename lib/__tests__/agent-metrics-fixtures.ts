/** Shared in-memory builders for the agent-metrics tests (E2, #182). Nothing is read from disk. */
import type { PendingResponse, TokenCounts, TranscriptRecord } from '../types/agent-metrics/metrics'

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

/** The record that names a session. */
export const named = (agentName: string): TranscriptRecord =>
  record('agent-name', null, { agentName })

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

export const pending = (overrides: Partial<PendingResponse> = {}): PendingResponse => ({
  requestId: 'req-1',
  agent: 'boba',
  model: 'claude-opus-5-5',
  effort: 'medium',
  branch: 'sprint-7-t9',
  subagent: false,
  startedAt: T0,
  endedAt: T0 + 2000,
  tokens: tokens({ output: 100 }),
  ...overrides,
})
