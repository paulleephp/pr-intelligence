import type { TranscriptRecord } from './metrics'

/** One transcript file, already parsed. `agent` is set for a subagent file (its parent's agent). */
export interface TranscriptFile {
  records: TranscriptRecord[]
  agent?: string
  sidechain: boolean
}
