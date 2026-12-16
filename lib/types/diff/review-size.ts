import type { PatternSeverity } from './pattern'

// R008, review size: the counted JS/TS lines of the whole PR (S7-T26).
export interface ReviewSize {
  lines: number
  severity: PatternSeverity | null
}

// Counted lines per JS/TS file, after the review-size exclusions.
export type ReviewLines = Map<string, number>
