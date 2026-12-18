import type { TranscriptFile } from '../types/agent-metrics/collect'
import type { AgentResponse, TranscriptRecord } from '../types/agent-metrics/metrics'
import {
  AGENT_NAME_TYPE,
  ASSISTANT_TYPE,
  DETACHED_BRANCH,
  DETACHED_HEAD,
  NO_BRANCH,
  TURN_RECORD_TYPES,
  UNNAMED_AGENT,
} from './constants'

const branchLabel = (branch?: string): string =>
  branch === DETACHED_HEAD ? DETACHED_BRANCH : (branch ?? NO_BRANCH)

/** The session's name: the last `agent-name` record, since a session can be renamed. */
export const agentNameOf = (records: TranscriptRecord[]): string | undefined =>
  records.findLast(({ type, agentName }) => type === AGENT_NAME_TYPE && agentName)?.agentName

/**
 * Responses in one transcript file. Lines of one response share a requestId: the first line
 * starts it, the last one ends it and carries its final usage. Latency is measured from the
 * record before the response (a user turn or tool result), so it's approximate.
 */
export const collectResponses = ({
  records,
  agent,
  sidechain,
}: TranscriptFile): AgentResponse[] => {
  const name = agent ?? agentNameOf(records) ?? UNNAMED_AGENT
  const byRequest = new Map<string, AgentResponse>()
  let previousTurn: number | null = null
  for (const record of records) {
    const { type, timestamp, requestId, tokens } = record
    if (timestamp === null || !TURN_RECORD_TYPES.includes(type)) continue
    const isResponse = type === ASSISTANT_TYPE && requestId && tokens
    if (!isResponse) {
      previousTurn = timestamp
      continue
    }
    const existing = byRequest.get(requestId)
    if (existing) {
      existing.end = Math.max(existing.end, timestamp)
      existing.tokens = tokens
    } else {
      byRequest.set(requestId, {
        requestId,
        agent: name,
        branch: branchLabel(record.gitBranch),
        model: record.model ?? '',
        requestedAt: previousTurn,
        start: timestamp,
        end: timestamp,
        latencyMs: null,
        tokens,
        sidechain,
      })
    }
    previousTurn = timestamp
  }
  return [...byRequest.values()].map((response) => {
    const { requestedAt, end } = response
    const latencyMs = requestedAt === null ? null : end - requestedAt
    return { ...response, latencyMs }
  })
}

/** Counts a response once across files: a resumed or forked session repeats earlier lines. */
export const dedupeResponses = (responses: AgentResponse[]): AgentResponse[] => {
  const seen = new Map<string, AgentResponse>()
  for (const response of responses) {
    if (!seen.has(response.requestId)) seen.set(response.requestId, response)
  }
  return [...seen.values()]
}
