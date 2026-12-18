import type { z } from 'zod'
import type { agentResponseSchema } from '../../schemas/agent-response'

export interface TokenCounts {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  thinking: number
}

/** The only fields read from a transcript line: usage, timestamps and IDs, never message text. */
export interface TranscriptRecord {
  type: string
  timestamp: number | null
  agentName?: string
  gitBranch?: string
  requestId?: string
  model?: string
  effort?: string
  tokens?: TokenCounts
}

export type AgentResponseRecord = z.infer<typeof agentResponseSchema>

/** A response while its lines are gathered; times in ms. */
export interface PendingResponse {
  requestId: string
  agent: string
  model: string | null
  effort: string | null
  branch: string
  subagent: boolean
  startedAt: number | null
  endedAt: number
  tokens: TokenCounts
}
