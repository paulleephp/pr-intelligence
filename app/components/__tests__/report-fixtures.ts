/**
 * Reports for the component tests (PRReport): one changed file per severity, files the engine
 * can't scan, and reports built from them with the real engine.
 */
import { buildAnalysis, mockPRMetadataSuccess } from '@/lib/__tests__/fixtures/api-response'
import { MOCK_SECRETS } from '@/lib/__tests__/fixtures/rules'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metadata'
import type { PRReport } from '@/types/ui/report'

// The analysis response, shared with the server tests; components get it through here.
export { buildAnalysis }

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
  // R03 reports token formats only, so the name holds a real-looking token.
  critical: changed('src/config.ts', `+const github_token = "${MOCK_SECRETS.ghp}";`, {
    additions: 10,
    deletions: 2,
  }),
  high: changed('src/hash.ts', '+const d = md5(input);', { additions: 4, deletions: 4 }),
  // R05 (password hashing), medium.
  medium: changed('src/users/password.ts', '+const hash = await bcrypt.hash(pw, 10);', {
    additions: 3,
    deletions: 0,
  }),
  // R01 (auth path), low. Backend: no known tool's config.
  low: changed('auth.config.ts', `+  base: "/",`, { additions: 1, deletions: 0 }),
  // Scanned (JS/TS) with no finding.
  clean: changed('docs/example.ts', '+export const a = 1', {
    additions: 2,
    deletions: 1,
    status: 'added',
  }),
} satisfies Record<string, ChangedFile>

/** 120 clean JS/TS lines: a medium review size and no findings, since size isn't one. */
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
  /** Not JS or TS, so not scanned, and on the files-to-review list as a dependency file. */
  notJsTs: changed('package.json', `+    "zod": "^3.22.0",`, { additions: 1, deletions: 0 }),
  /** No patch, but a path rule still fires (R06, low). */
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
