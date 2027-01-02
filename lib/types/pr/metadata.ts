import type { BlastRadius } from '../diff/blast-radius'
import type { FileType, PRFileStatus } from '../diff/file'
import type { FileToReview } from '../diff/files-to-review'
import type { DiffHunks } from '../diff/hunk'
import type { Pattern, PatternSeverity } from '../diff/pattern'
import type { ReviewSize } from '../diff/review-size'
import type { PrChangeSummary } from '../diff/summary'
import type { AskClaudePreview, PullText } from '../llm/ask-claude'

/** A changed file as the analysis response lists it: no diff. */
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
}

export interface CodeAnalysis {
  filename: string
  /** R02: every removed or changed check in the file. */
  authPatterns: Pattern[]
  passwordHashingPatterns: Pattern | null
  cryptoAlgoPatterns: Pattern | null
  unsafeNavigation: Pattern | null
  dangerousCodeCalls: Pattern | null
  /** R09. */
  fixedOAuthState: Pattern | null
  /** R11. */
  tlsChecksOff: Pattern | null
  /** R10. */
  sqlFromStrings: Pattern | null
  /** R12. */
  unverifiedJwt: Pattern | null
  /** R14. */
  failOpenCatch: Pattern | null
  /** R13. */
  weakRandomSecret: Pattern | null
  /** R15. */
  openCors: Pattern | null
}

export type CodePatternFindings = Omit<CodeAnalysis, 'filename'>

export interface CategoryAnalysis {
  filename: string
  category: Pattern[]
}

// not-js-ts: only JS/TS files are scanned.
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
  /** Files the rule fired in. */
  count: number
  /** Findings the rule has, when more than `count`: e.g. 80 removed checks in 20 files. */
  findingCount?: number
}

export interface PRAggregate {
  /** Every finding, each removed or changed check included. */
  findings: Pattern[]
  /** Each rule once per file. */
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
  /** What "Ask Claude" would send, without the prompt or any code. */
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
