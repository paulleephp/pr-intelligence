import { agentResponseSchema } from '../schemas/agent-response'
import type { TranscriptFile } from '../types/agent-metrics/collect'
import type { AgentResponseRecord } from '../types/agent-metrics/metrics'
import { collectResponses, dedupeResponses, toResponseRecord } from './collect'

/**
 * One record per response from all files, each counted once, oldest first. Each record is checked
 * against the schema, so the file never holds a field the dashboard doesn't expect.
 */
export const buildResponseRecords = (files: TranscriptFile[]): AgentResponseRecord[] =>
  dedupeResponses(files.flatMap(collectResponses))
    .sort((a, b) => a.endedAt - b.endedAt)
    .map((response) => agentResponseSchema.parse(toResponseRecord(response)))

/** JSON Lines: one record per line. */
export const toJsonLines = (records: AgentResponseRecord[]): string =>
  records.map((record) => `${JSON.stringify(record)}\n`).join('')
