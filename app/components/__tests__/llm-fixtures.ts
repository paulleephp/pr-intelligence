/**
 * Reports for the "Ask Claude" section's tests (S7-T5), one per state. Built with the real engine
 * where it can produce the state; otherwise the preview is replaced (replacePreview).
 */

import { MOCK_SECRETS } from '@/lib/__tests__/fixtures/rules'
import type { AskClaudeOutcome, AskClaudePreview } from '@/lib/types/llm/ask-claude'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import type { PRReport } from '@/types/ui/report'
import { buildReport, FILES, REVIEW_SIZE_ONLY } from './fixtures'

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
  /** R01, an auth path: deterministic. */
  authPath: FILES.low,
} satisfies Record<string, ChangedFile>

/** R06 in four files: three sent, the fourth not-sent-limit. */
export const getFourHashFiles = (): ChangedFile[] =>
  ['a', 'b', 'c', 'd'].map((name) => getChangedFile(`src/${name}.ts`, MD5))

/** The report with its "Ask Claude" preview replaced. */
export const replacePreview = (report: PRReport, preview: Partial<AskClaudePreview>): PRReport => ({
  ...report,
  analysis: {
    ...report.analysis,
    askClaude: { ...report.analysis.askClaude, ...preview },
  },
})

/** The report with one finding's outcome and reason replaced, by its position in the preview. */
export const replaceOutcome = (
  report: PRReport,
  index: number,
  outcome: AskClaudeOutcome,
  reason = `Reason for ${outcome}.`,
): PRReport => {
  const findings = report.analysis.askClaude.findings.map((finding, i) =>
    i === index ? { ...finding, outcome, reason } : finding,
  )
  return replacePreview(report, { findings })
}

/** One sent finding (R06), a prompt of the given length. */
export const getReadyReport = (promptChars = 3_000): PRReport =>
  replacePreview(buildReport([ASK_FILES.hash]), { promptChars, promptBytes: promptChars })

/** A private repository: nothing can be sent, so the preview has no findings. */
export const getPrivateReport = (): PRReport =>
  replacePreview(buildReport([ASK_FILES.hash]), {
    available: false,
    reason: 'private-repo',
    findings: [],
    promptBytes: undefined,
    promptChars: undefined,
  })

/** One sent finding, but the prompt is over the byte limit. */
export const getTooLargeReport = (promptBytes = 58_400): PRReport =>
  replacePreview(buildReport([ASK_FILES.hash]), {
    available: false,
    reason: 'too-large',
    promptBytes,
    promptChars: promptBytes,
  })

/** A clean file: no findings, so nothing is eligible. */
export const getNoFindingsReport = (): PRReport => buildReport([FILES.clean])

/** Only R04, the PR's size: a finding with no line. */
export const getReviewSizeOnlyReport = (): PRReport => buildReport([REVIEW_SIZE_ONLY])

/** Only R01 (an auth path): every finding is deterministic. */
export const getAllDeterministicReport = (): PRReport => buildReport([ASK_FILES.authPath])

/** R03 and the R06 beside it, an R06 in a migration and an R01: nothing can be sent. */
export const getHeldBackReport = (): PRReport =>
  buildReport([ASK_FILES.secretAndHash, ASK_FILES.migration, ASK_FILES.authPath])
