/**
 * What the API answers (S8-C30): PR metadata, the analysis response and the error bodies, shared
 * by the server route tests and the app's component tests.
 */
import { analyzeDiff, summarizePr } from '@/lib/diff/core'
import { buildAskClaude, toPreview } from '@/lib/llm/ask-claude'
import type { ChangedFile, PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metadata'
import { mappedRepository } from './github-repository'

/**
 * Mock PR metadata for successful PR analysis
 */
export const mockPRMetadataSuccess: PRMetadata = {
  number: 123,
  title: 'Test PR',
  state: 'open',
  user: {
    login: 'user',
    avatar_url: 'https://avatars.githubusercontent.com/u/1',
    html_url: 'https://github.com/user',
  },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  mergeable: true,
  labels: [],
  head: { repo: { url: 'https://api.github.com/repos/user/repo' } },
  base: {
    repo: { url: 'https://api.github.com/repos/owner/repo' },
    ref: 'main',
  },
  html_url: 'https://github.com/owner/repo/pull/123',
  repository: mappedRepository,
}

/**
 * Mock changed files (GitHub listFiles shape, including patch)
 */
export const mockChangedFilesSuccess: ChangedFile[] = [
  {
    filename: 'src/index.ts',
    status: 'modified',
    additions: 1,
    deletions: 0,
    patch: '@@ -1 +1,2 @@\n const a = 1;\n+const b = 2;',
  },
]

/**
 * The analysis response for these files, as getFullPRAnalysis() builds it for a public
 * repository (S7-T1), with the real deterministic engine so the shape can't drift from the route.
 */
export const buildAnalysis = (changedFiles: ChangedFile[]): PRAnalysisResponse => {
  const analysis = analyzeDiff(changedFiles)
  const pull = { title: mockPRMetadataSuccess.title, body: null }
  const askClaude = buildAskClaude(pull, changedFiles, analysis.aggregate.findings, false)

  return {
    // The response leaves the diffs out (S7.2-T6).
    changedFiles: changedFiles.map(({ patch: _, ...file }) => file),
    prChangeSummary: summarizePr(changedFiles),
    analysis,
    askClaude: toPreview(askClaude),
  }
}

export const mockPRAnalysisSuccess = buildAnalysis(mockChangedFilesSuccess)
export const mockPRAnalysisNoChanges = buildAnalysis([])

/**
 * PR metadata variant (edge case: different PR number)
 */
export const mockPRMetadataNoChanges: PRMetadata = {
  ...mockPRMetadataSuccess,
  number: 456,
}

/**
 * Mock error responses
 */
export const mockErrorResponses = {
  tooManyFiles: {
    error: 'This PR has more than 300 changed files, which is too many to analyze.',
    status: 400,
  },
  notFound: {
    error: 'PR not found. Please verify the PR number is correct.',
    status: 404,
  },
  rateLimited: {
    error: 'PR Intelligence is busy right now. Try again in about 2 minutes.',
    status: 429,
    retryAfter: 120,
  },
  internalError: {
    error: 'Failed to fetch PR data',
    status: 500,
  },
}

/**
 * Mock request bodies
 */
export const mockPRUrls = {
  validPR: 'https://github.com/owner/repo/pull/123',
  emptyURL: '',
  invalidDomain: 'https://gitlab.com/owner/repo/pull/123',
  urlWithWhitespace: '  https://github.com/owner/repo/pull/123  ',
  invalidURL: 'not-a-url',
}
