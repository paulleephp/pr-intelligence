import { mockPRMetadataSuccess } from '@/app/__tests__/fixtures'
import { aggregateData } from '@/lib/diff/aggregator'
import { analyzeDiff, summarizePr } from '@/lib/diff/core'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { ChangedFile, PRAnalysis, PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metdata'
import type { PRReport } from '@/types/ui/report'

/**
 * No rule gives a low finding since S7-T22 (R005, the last one, was retired). The UI still shows
 * the level, so this file gets a made-up low finding, counted by the real aggregator.
 */
const LOW_FILE = 'vite.config.ts'
const LOW_FINDING: Pattern = {
  ruleId: 'R000',
  severity: 'low',
  filename: LOW_FILE,
  message: 'Made-up low finding (test only)',
}

const withLowFinding = (analysis: PRAnalysis): PRAnalysis => {
  if (!analysis.category.some((r) => r.filename === LOW_FILE)) {
    return analysis
  }
  const category = analysis.category.map((r) =>
    r.filename === LOW_FILE ? { ...r, category: [...r.category, LOW_FINDING] } : r,
  )
  const aggregate = aggregateData({
    secretReports: analysis.secret,
    categoryReports: category,
    codeReports: analysis.code,
  })
  return { ...analysis, category, aggregate }
}

/**
 * Build an analysis response with the REAL deterministic engine, so component tests
 * always receive the exact shape the backend produces. Only FILES.low's finding is made up.
 */
export const buildAnalysis = (changedFiles: ChangedFile[]): PRAnalysisResponse => ({
  changedFiles,
  prChangeSummary: summarizePr(changedFiles),
  analysis: withLowFinding(analyzeDiff(changedFiles)),
})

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
  critical: changed('src/config.ts', '+const github_token = "abcd1234";', {
    additions: 10,
    deletions: 2,
  }),
  high: changed('src/hash.ts', '+const d = md5(input);', { additions: 4, deletions: 4 }),
  // R001 (auth path). Was a CI workflow until R006 was removed (P19).
  medium: changed('src/auth/session.ts', '+export const maxAgeSeconds = 3600;', {
    additions: 3,
    deletions: 0,
  }),
  // A made-up low finding (LOW_FILE): no rule gives low.
  low: changed('vite.config.ts', '+  base: "/",', { additions: 1, deletions: 0 }),
  // Scanned (JS/TS) with no finding. Was README.md until S7-T22, when non-JS/TS files stopped
  // being scanned.
  clean: changed('docs/example.ts', '+export const a = 1', {
    additions: 2,
    deletions: 1,
    status: 'added',
  }),
} satisfies Record<string, ChangedFile>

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
  /** Not JS/TS, so not scanned (S7-T22), and on the files-to-review list as a dependency file. */
  notJsTs: changed('package.json', '+    "zod": "^3.22.0",', { additions: 1, deletions: 0 }),
  /** No patch, but a path rule still fires (R014, high). Was a deleted migration (R004) before S7-T22. */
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
