import type { TranscriptFile } from '../types/agent-metrics/collect'
import { collectResponses, dedupeResponses } from './collect'
import { formatMetrics } from './report'
import { summarize } from './summarize'

/** Responses from all files, each counted once, summarized and formatted. */
export const buildMetrics = (files: TranscriptFile[]) => {
  const responses = dedupeResponses(files.flatMap(collectResponses))
  const report = summarize(responses, files.length)
  const text = formatMetrics(report)
  return { report, text }
}
