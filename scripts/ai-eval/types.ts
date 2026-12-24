import type { ChangedFile } from '@/types/pr/metadata'

/** Why an AI-eligible finding (R002/R012/R013/R015/R016) would not be sent, as S7-T1 decides. */
export type ExclusionReason =
  | 'not-js-ts'
  | 'excluded-file-rule'
  | 'excluded-file-path'
  | 'unlocated'
  | 'possible-secret'

/** One finding as S7-T1 would send it: the rule, its file and the patch lines around it. */
export interface PayloadEntry {
  id: string
  ruleId: string
  condition: string
  filename: string
  snippet: string
}

/** The PR to analyse, with its changed files as GitHub returns them. */
export interface EvalPr {
  repo: string
  number: number
  url: string
  files: ChangedFile[]
}

/** An R002/R012/R013/R015/R016 finding and whether S7-T1 would send it. */
export interface CandidateFinding {
  id: string
  ruleId: string
  filename: string
  line: number | null
  inTestFile: boolean
  eligible: boolean
  exclusion: ExclusionReason | null
}

/** Part 1's result for one PR. */
export interface PrResult {
  repo: string
  number: number
  url: string
  filesChanged: number
  findingsByRule: Record<string, number>
  candidates: CandidateFinding[]
  payload: PayloadEntry[]
  payloadBytes: number
}

/** A window of patch lines, with the `+`/`-`/space markers kept. */
export interface PatchLine {
  text: string
  marker: string
  newLine: number
  /** The line in the old file, for removed and unchanged lines (S7.2-T19). */
  oldLine?: number
  hunk: number
}
