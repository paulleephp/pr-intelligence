/**
 * Reports for the "Ask Claude" section's tests (S7-T5), one per state. Built with the real engine
 * where it can produce the state; otherwise the preview is overridden (overridePreview).
 */

import { MOCK_SECRETS } from '@/lib/__tests__/fixtures/rules'
import type {
  AskClaudeOutcome,
  AskClaudePreview,
  NotIncludedFile,
} from '@/lib/types/llm/ask-claude'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import type { PRReport } from '@/types/ui/report'
import { buildReport, FILES, REVIEW_SIZE_ONLY } from './report-fixtures'

const getChangedFile = (filename: string, ...lines: string[]): ChangedFile => ({
  filename,
  status: 'modified',
  additions: lines.length,
  deletions: 0,
  patch: `@@ -1 +1 @@\n${lines.map((line) => `+${line}`).join('\n')}`,
})

const MD5 = 'const d = md5(input);'

export const ASK_FILES = {
  /** R06: sent. */
  hash: FILES.high,
  /**
   * R03 and R06 in one file: R03 excluded-security, R06 excluded-file (secrets label). A token, as
   * R03 reports token formats only since S8-C12.
   */
  secretAndHash: getChangedFile('src/keys.ts', `const github_token = "${MOCK_SECRETS.ghp}";`, MD5),
  /** R06 in a migration: excluded-file (config, environment or migration label). */
  migration: getChangedFile('db/migrations/001_init.ts', MD5),
  /**
   * R01, an auth path: deterministic. A known tool's config file, so it isn't sent either (only
   * known tools' config is left out since S8-C25).
   */
  authPath: getChangedFile('src/auth/jest.config.ts', 'export default { roots: ["<rootDir>"] }'),
} satisfies Record<string, ChangedFile>

/** R06 in four files: three sent, the fourth not-sent-limit. */
export const getFourHashFiles = (): ChangedFile[] =>
  ['a', 'b', 'c', 'd'].map((name) => getChangedFile(`src/${name}.ts`, MD5))

/** The report with its "Ask Claude" preview overridden. */
export const overridePreview = (
  report: PRReport,
  preview: Partial<AskClaudePreview>,
): PRReport => ({
  ...report,
  analysis: {
    ...report.analysis,
    askClaude: { ...report.analysis.askClaude, ...preview },
  },
})

/** The report with one finding's outcome and reason overridden, by its position in the preview. */
export const overrideOutcome = (
  report: PRReport,
  index: number,
  outcome: AskClaudeOutcome,
  reason = `Reason for ${outcome}.`,
): PRReport => {
  const findings = report.analysis.askClaude.findings.map((finding, i) =>
    i === index ? { ...finding, outcome, reason } : finding,
  )
  return overridePreview(report, { findings })
}

/** One sent finding (R06), a prompt of the given length. */
export const getReadyReport = (promptChars = 3_000): PRReport =>
  overridePreview(buildReport([ASK_FILES.hash]), { promptChars, promptBytes: promptChars })

/** A private repository: nothing can be sent, so the preview has no findings. */
export const getPrivateReport = (): PRReport =>
  overridePreview(buildReport([ASK_FILES.hash]), {
    available: false,
    reason: 'private-repo',
    findings: [],
    promptBytes: undefined,
    promptChars: undefined,
  })

/** One sent finding, but the prompt is over the byte limit. */
export const getTooLargeReport = (promptBytes = 58_400): PRReport =>
  overridePreview(buildReport([ASK_FILES.hash]), {
    available: false,
    reason: 'too-large',
    promptBytes,
    promptChars: promptBytes,
  })

/**
 * A clean test file: no findings, and no JS/TS code that may be sent, so nothing is eligible. A
 * clean file that may be sent gets a general review instead (S8-C18): getGeneralReviewReport.
 */
export const getNoFindingsReport = (): PRReport =>
  buildReport([getChangedFile('src/clean.test.ts', 'export const a = 1')])

/** A medium-size PR with no findings: a general review (S8-C18). */
export const getReviewSizeOnlyReport = (): PRReport => buildReport([REVIEW_SIZE_ONLY])

/** A medium-size PR with no findings, and no code that could be sent: nothing is eligible. */
export const getReviewSizeNothingSentReport = (): PRReport =>
  overridePreview(getReviewSizeOnlyReport(), {
    available: false,
    reason: 'nothing-eligible',
    mode: undefined,
    promptBytes: undefined,
    promptChars: undefined,
  })

/** A clean file and no findings: a general review (S8-C18), with these files left out. */
export const getGeneralReviewReport = (notIncluded: NotIncludedFile[] = []): PRReport =>
  overridePreview(buildReport([FILES.clean]), notIncluded.length > 0 ? { notIncluded } : {})

/** R06 in a migration, held back, beside a clean file: a general review of held-back findings. */
export const getHeldBackGeneralReport = (): PRReport =>
  buildReport([ASK_FILES.migration, FILES.clean])

/** Only R01 (an auth path): every finding is deterministic. */
export const getAllDeterministicReport = (): PRReport => buildReport([ASK_FILES.authPath])

/** R03 and the R06 beside it, an R06 in a migration and an R01: nothing can be sent. */
export const getHeldBackReport = (): PRReport =>
  buildReport([ASK_FILES.secretAndHash, ASK_FILES.migration, ASK_FILES.authPath])
