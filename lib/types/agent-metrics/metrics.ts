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
  tokens?: TokenCounts
}

/** One model response, counted once however many transcript lines it was split over. */
export interface AgentResponse {
  requestId: string
  agent: string
  branch: string
  model: string
  // The record the request followed (user turn, tool result or earlier response), if any.
  requestedAt: number | null
  start: number
  end: number
  latencyMs: number | null
  tokens: TokenCounts
  sidechain: boolean
}

export interface Distribution {
  median: number | null
  p90: number | null
  mean: number | null
}

export interface TaskSummary {
  agent: string
  branch: string
  responses: number
  subagentResponses: number
  tokens: TokenCounts
  outputPerResponse: Distribution
  secondsPerResponse: Distribution
  spanHours: number
}

export interface AgentSummary {
  agent: string
  responses: number
  subagentResponses: number
  tokens: TokenCounts
  outputPerResponse: Distribution
  secondsPerResponse: Distribution
  // Share of responses from sessions on a detached HEAD, which no task row can count.
  detachedShare: number
}

export interface MetricsReport {
  generatedAt: string
  transcriptFiles: number
  agents: AgentSummary[]
  tasks: TaskSummary[]
}
