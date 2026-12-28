import type { BlastRadius } from '../diff/blast-radius'
import type { FileType, PRFileStatus } from '../diff/file'
import type { FileToReview } from '../diff/files-to-review'
import type { DiffHunks } from '../diff/hunk'
import type { Pattern, PatternSeverity } from '../diff/pattern'
import type { ReviewSize } from '../diff/review-size'
import type { PrChangeSummary } from '../diff/summary'
import type { AskClaudePreview, PullText } from '../llm/ask-claude'

/** A changed file as the analysis response lists it: no diff (S7.2-T6). */
export interface ChangedFileSummary {
  filename: string
  status: PRFileStatus
  additions: number
  deletions: number
}

/** A changed file on the server, with its diff for the analysis. */
export interface ChangedFile extends ChangedFileSummary {
  patch: string
}

export interface SecretAnalysis {
  filename: string
  secret: Pattern | null
  apiKey: Pattern | null
  password: Pattern | null
  ssh: Pattern | null
}

export interface CodeAnalysis {
  filename: string
  /** R02: every removed or changed check in the file (S7.2-T15). */
  authPatterns: Pattern[]
  passwordHashingPatterns: Pattern | null
  cryptoAlgoPatterns: Pattern | null
  unsafeNavigation: Pattern | null
  dangerousCodeCalls: Pattern | null
  /** R11 (S7.2-T22). */
  fixedOAuthState: Pattern | null
  /** R13 (S8-C2). */
  tlsChecksOff: Pattern | null
  /** R12 (S8-C2). */
  sqlFromStrings: Pattern | null
  /** R14 (S8-C2). */
  unverifiedJwt: Pattern | null
  /** R16 (S8-C2). */
  failOpenCatch: Pattern | null
  /** R15 (S8-C2). */
  weakRandomSecret: Pattern | null
  /** R17 (S8-C2). */
  openCors: Pattern | null
}

export type CodePatternFindings = Omit<CodeAnalysis, 'filename'>

export interface CategoryAnalysis {
  filename: string
  category: Pattern[]
}

// not-js-ts: only JS/TS files are scanned (S7-T22).
export type UnscannedReason = 'binary' | 'no-patch' | 'not-js-ts'

export interface UnscannedFile {
  filename: string
  reason: UnscannedReason
}

export interface CodeReportArg {
  hunks: DiffHunks
  filename: string
}

export interface PRAnalysis {
  unscannedFiles: UnscannedFile[]
  filesToReview: FileToReview[]
  fileTypes: Record<string, FileType>
  reviewSize: ReviewSize
  aggregate: PRAggregate
  blastRadius: BlastRadius
}

export type SeverityCounts = Record<PatternSeverity, number>

export interface RuleCount {
  ruleId: string
  condition: string
  severity: PatternSeverity
  /** Files the rule fired in (R04: 1, for the whole PR). */
  count: number
  /** Findings the rule has, when more than `count`: e.g. 80 removed checks in 20 files. */
  findingCount?: number
}

export interface PRAggregate {
  /** Every finding, each removed or changed check included. */
  findings: Pattern[]
  /** Each rule once per file, plus R04 once for the PR (S7.2-T17). */
  totalFindings: number
  /** Counted the same way as `totalFindings`. */
  severityCounts: SeverityCounts
  ruleCounts: RuleCount[]
  fileSeverity: Record<string, PatternSeverity>
  fileSeverityCounts: SeverityCounts
  overallSeverity: PatternSeverity | null
}

export interface PRAnalysisResponse {
  changedFiles: ChangedFileSummary[]
  prChangeSummary: PrChangeSummary
  analysis: PRAnalysis
  /** What "Ask Claude" would send, without the prompt or any code (S7-T1). */
  askClaude: AskClaudePreview
}

/** What the analysis reads from the PR itself. */
export interface PullForAnalysis extends PullText {
  changedFiles: number
  isPrivate: boolean
}

export interface ErrorResponse {
  error: string
  status: number
  retryAfter?: number // Seconds, sent as Retry-After with a 429; not in the response body.
}

export type ServerResponse<T> = T | ErrorResponse
