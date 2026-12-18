import { z } from 'zod'
import { AGENT_RESPONSE_SCHEMA_VERSION } from '../agent-metrics/constants'

const tokenCount = z.number().int().nonnegative()

/**
 * One model response, one line of metrics/agent-responses.jsonl (E2). The agent-dashboard project
 * reads these names, so change them only with a new schemaVersion. Strict: a field not listed here
 * fails the run instead of being dropped, so nothing unvetted reaches the file.
 */
export const agentResponseSchema = z.strictObject({
  schemaVersion: z.literal(AGENT_RESPONSE_SCHEMA_VERSION),
  // Anthropic's request ID: a response split over several transcript lines is written once.
  requestId: z.string().min(1),
  // The session's last `agent-name`, or "(unnamed)". A subagent's response takes its parent's.
  agent: z.string().min(1),
  model: z.string().nullable(),
  // The response line's `effort` (e.g. "medium"); null when the transcript has none.
  effort: z.string().nullable(),
  // The session's start-folder branch: "(detached)" for a detached HEAD, "(none)" if missing.
  branch: z.string().min(1),
  subagent: z.boolean(),
  // ISO times: the record the request followed (user turn, tool result or earlier response),
  // null for a session's first line; and the response's last line.
  startedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime(),
  tokens: z.strictObject({
    input: tokenCount,
    output: tokenCount,
    cacheRead: tokenCount,
    cacheWrite: tokenCount,
    thinking: tokenCount,
  }),
})
