import { mockPRMetadataSuccess } from '@/app/__tests__/fixtures'
import { FAKE as MOCK_SECRETS } from '@/lib/__tests__/fixtures/rules'
import { analyzeDiff, summarizePr } from '@/lib/diff/core'
import { buildAskClaude, toPreview, wholePrRuleIds } from '@/lib/llm/ask-claude'
import type { ChangedFile, PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metdata'
import type { PRReport } from '@/types/ui/report'

/**
 * Build an analysis response with the REAL deterministic engine, so component tests
 * always receive the exact shape the backend produces.
 */
export const buildAnalysis = (changedFiles: ChangedFile[]): PRAnalysisResponse => {
  const analysis = analyzeDiff(changedFiles)
  // As getFullPRAnalysis builds it, for a public repository (S7-T1).
  const pull = { title: mockPRMetadataSuccess.title, body: null }
  const { aggregate } = analysis
  const wholePrRules = wholePrRuleIds(aggregate)
  const askClaude = buildAskClaude(pull, changedFiles, aggregate.findings, false, wholePrRules)
  return {
    // The response leaves the diffs out (S7.2-T6).
    changedFiles: changedFiles.map(({ patch: _, ...file }) => file),
    prChangeSummary: summarizePr(changedFiles),
    analysis,
    askClaude: toPreview(askClaude),
  }
}

export const buildReport = (
  changedFiles: ChangedFile[],
  metadata: Partial<PRMetadata> = {},
): PRReport => ({
  metadata: { ...mockPRMetadataSuccess, ...metadata },
  analysis: buildAnalysis(changedFiles),
})

const changed = (
  filename: string,
  patch: string,
  overrides: Partial<ChangedFile> = {},
): ChangedFile => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: `@@ -1 +1 @@\n${patch}`,
  ...overrides,
})

/** One file per severity level, plus one clean file. */
export const FILES = {
  // R03 reports token formats only since S8-C12, so the name holds a real-looking token.
  critical: changed('src/config.ts', `+const github_token = "${MOCK_SECRETS.ghp}";`, {
    additions: 10,
    deletions: 2,
  }),
  high: changed('src/hash.ts', '+const d = md5(input);', { additions: 4, deletions: 4 }),
  // R07 (password hashing), medium since S7-T25. Was an auth path (R01) until S7-T25 made R01 low.
  medium: changed('src/users/password.ts', '+const hash = await bcrypt.hash(pw, 10);', {
    additions: 3,
    deletions: 0,
  }),
  // R01 (auth path), low since S7-T25. A Config file, as vite.config.ts was before.
  low: changed('auth.config.ts', `+  base: "/",`, { additions: 1, deletions: 0 }),
  // Scanned (JS/TS) with no finding. Was README.md until S7-T22, when non-JS/TS files stopped
  // being scanned.
  clean: changed('docs/example.ts', '+export const a = 1', {
    additions: 2,
    deletions: 1,
    status: 'added',
  }),
} satisfies Record<string, ChangedFile>

/** 120 clean JS/TS lines: R04 (review size, low from 100 lines) is the PR's only finding. */
export const REVIEW_SIZE_ONLY = changed(
  'src/big.ts',
  Array.from({ length: 120 }, (_, i) => `+export const a${i} = ${i}`).join('\n'),
  { additions: 120, deletions: 0, status: 'added' },
)

/** Files the engine can't scan for content (analysis.unscannedFiles). */
export const UNSCANNED = {
  binary: {
    filename: 'assets/logo.png',
    status: 'modified',
    additions: 0,
    deletions: 0,
    patch: 'Binary files a/assets/logo.png and b/assets/logo.png differ',
  },
  noPatch: { filename: 'src/old.ts', status: 'removed', additions: 0, deletions: 40, patch: '' },
  /** GitHub sends no patch for a file it lists as unchanged. */
  unchanged: {
    filename: 'src/same.ts',
    status: 'unchanged',
    additions: 0,
    deletions: 0,
    patch: '',
  },
  /** Not JS or TS, so not scanned (S7-T22), and on the files-to-review list as a dependency file. */
  notJsTs: changed('package.json', `+    "zod": "^3.22.0",`, { additions: 1, deletions: 0 }),
  /** No patch, but a path rule still fires (R08, low since S7-T25). Was a deleted migration (R004) before S7-T22. */
  deletedSecurity: {
    filename: 'src/security/legacy.ts',
    status: 'removed',
    additions: 0,
    deletions: 30,
    patch: '',
  },
} satisfies Record<string, ChangedFile>

export const mixedReport = (): PRReport =>
  buildReport([FILES.clean, FILES.low, FILES.medium, FILES.high, FILES.critical])

export const cleanReport = (): PRReport => buildReport([FILES.clean])
