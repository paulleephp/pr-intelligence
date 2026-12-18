import type { TranscriptFile } from '../types/agent-metrics/collect'
import type {
  AgentResponseRecord,
  PendingResponse,
  TranscriptRecord,
} from '../types/agent-metrics/metrics'
import {
  AGENT_NAME_TYPE,
  AGENT_RESPONSE_SCHEMA_VERSION,
  ASSISTANT_TYPE,
  DETACHED_BRANCH,
  DETACHED_HEAD,
  NO_BRANCH,
  SYNTHETIC_MODEL,
  TURN_RECORD_TYPES,
  UNNAMED_AGENT,
} from './constants'

const branchLabel = (branch?: string): string =>
  branch === DETACHED_HEAD ? DETACHED_BRANCH : (branch ?? NO_BRANCH)

const toIso = (ms: number | null): string | null =>
  ms === null ? null : new Date(ms).toISOString()

/** The session's name: the last `agent-name` record, since a session can be renamed. */
export const agentNameOf = (records: TranscriptRecord[]): string | undefined =>
  records.findLast(({ type, agentName }) => type === AGENT_NAME_TYPE && agentName)?.agentName

/**
 * Responses in one transcript file. Lines of one response share a requestId: the last one ends it
 * and carries its final usage. A response starts at the record before its first line.
 */
export const collectResponses = ({
  records,
  agent,
  sidechain,
}: TranscriptFile): PendingResponse[] => {
  const name = agent ?? agentNameOf(records) ?? UNNAMED_AGENT
  const byRequest = new Map<string, PendingResponse>()
  let previousTurn: number | null = null
  for (const record of records) {
    const { type, timestamp, requestId, tokens } = record
    if (timestamp === null || !TURN_RECORD_TYPES.includes(type)) continue
    if (record.model === SYNTHETIC_MODEL) continue
    const isResponse = type === ASSISTANT_TYPE && requestId && tokens
    if (!isResponse) {
      previousTurn = timestamp
      continue
    }
    const existing = byRequest.get(requestId)
    if (existing) {
      existing.endedAt = Math.max(existing.endedAt, timestamp)
      existing.tokens = tokens
    } else {
      byRequest.set(requestId, {
        requestId,
        agent: name,
        model: record.model ?? null,
        effort: record.effort ?? null,
        branch: branchLabel(record.gitBranch),
        subagent: sidechain,
        startedAt: previousTurn,
        endedAt: timestamp,
        tokens,
      })
    }
    previousTurn = timestamp
  }
  return [...byRequest.values()]
}

/** Counts a response once across files: a resumed or forked session repeats earlier lines. */
export const dedupeResponses = (responses: PendingResponse[]): PendingResponse[] => {
  const seen = new Map<string, PendingResponse>()
  for (const response of responses) {
    if (!seen.has(response.requestId)) seen.set(response.requestId, response)
  }
  return [...seen.values()]
}

export const toResponseRecord = (response: PendingResponse): AgentResponseRecord => {
  const { startedAt, endedAt, ...rest } = response
  const startedIso = toIso(startedAt)
  const endedIso = new Date(endedAt).toISOString()
  return {
    schemaVersion: AGENT_RESPONSE_SCHEMA_VERSION,
    ...rest,
    startedAt: startedIso,
    endedAt: endedIso,
  }
}
