import type { ChangedFile } from '@/lib/types/pr/metadata'

/** Why an AI-eligible finding (R02/R04/R05/R07/R08) would not be sent, as "Ask Claude" decided. */
export type ExclusionReason =
  | 'not-js-ts'
  | 'excluded-file-rule'
  | 'excluded-file-path'
  | 'unlocated'
  | 'possible-secret'

/** One finding as "Ask Claude" would send it: the rule, its file and the patch lines around it. */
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

/** An R02/R04/R05/R07/R08 finding and whether "Ask Claude" would send it. */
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
