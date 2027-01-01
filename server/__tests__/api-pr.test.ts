import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app'
import { createMockRequest } from './test-utils'

const { mockGetPRMetadata, mockGetFullPRAnalysis } = vi.hoisted(() => ({
  mockGetPRMetadata: vi.fn(),
  mockGetFullPRAnalysis: vi.fn(),
}))

vi.mock('@/lib/github/pr-metadata/get', () => ({
  getPRMetadata: mockGetPRMetadata,
  getFullPRAnalysis: mockGetFullPRAnalysis,
}))

import {
  mockErrorResponses,
  mockPRAnalysisSuccess,
  mockPRMetadataNoChanges,
  mockPRMetadataSuccess,
  mockPRUrls,
} from '@/lib/__tests__/fixtures/api-response'

const PR_PATH = '/api/pr'
const ANALYSIS_PATH = '/api/pr/analysis'

describe('GET /api/pr', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should return PR metadata for a valid url query', async () => {
    mockGetPRMetadata.mockResolvedValueOnce(mockPRMetadataSuccess)

    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.validPR))
    const responseBody = await response.json()

    expect(response.status).toBe(200)
    expect(responseBody.number).toBe(123)
    expect(responseBody.title).toBe('Test PR')
    expect(mockGetPRMetadata).toHaveBeenCalledWith('owner', 'repo', 123)
  })

  it('should return 400 when url query is missing', async () => {
    const response = await app.request(createMockRequest(PR_PATH))
    const responseBody = await response.json()

    expect(response.status).toBe(400)
    expect(responseBody.error).toBeTruthy()
    expect(mockGetPRMetadata).not.toHaveBeenCalled()
  })

  it('should return 400 for empty url query', async () => {
    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.emptyURL))

    expect(response.status).toBe(400)
  })

  it('should return 400 for invalid PR URL format', async () => {
    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.invalidDomain))
    const responseBody = await response.json()

    expect(response.status).toBe(400)
    expect(responseBody.error).toContain('Invalid')
  })

  it('should return 404 when PR not found', async () => {
    mockGetPRMetadata.mockResolvedValueOnce(mockErrorResponses.notFound)

    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.validPR))
    const responseBody = await response.json()

    expect(response.status).toBe(404)
    expect(responseBody.error).toContain('not found')
  })

  it("should return 429 with GitHub's wait as Retry-After, not in the body", async () => {
    mockGetPRMetadata.mockResolvedValueOnce(mockErrorResponses.rateLimited)

    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.validPR))

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('120')
    expect(await response.json()).toEqual({ error: mockErrorResponses.rateLimited.error })
  })

  it('should return 500 for internal errors', async () => {
    mockGetPRMetadata.mockResolvedValueOnce(mockErrorResponses.internalError)

    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.validPR))
    const responseBody = await response.json()

    expect(response.status).toBe(500)
    expect(responseBody.error).toBeTruthy()
  })

  it('should trim whitespace from URL', async () => {
    mockGetPRMetadata.mockResolvedValueOnce(mockPRMetadataNoChanges)

    const response = await app.request(createMockRequest(PR_PATH, mockPRUrls.urlWithWhitespace))

    expect(response.status).toBe(200)
  })
})

describe('GET /api/pr/analysis', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should return analysis for a valid url query', async () => {
    mockGetFullPRAnalysis.mockResolvedValueOnce(mockPRAnalysisSuccess)

    const response = await app.request(createMockRequest(ANALYSIS_PATH, mockPRUrls.validPR))
    const responseBody = await response.json()

    expect(response.status).toBe(200)
    expect(mockGetFullPRAnalysis).toHaveBeenCalledWith('owner', 'repo', 123)
    expect(responseBody.changedFiles).toHaveLength(1)
    expect(responseBody.prChangeSummary.filesChanged).toBe(1)
    expect(responseBody.analysis.aggregate.overallSeverity).toBeNull()
  })

  it('should return 400 when url query is missing', async () => {
    const response = await app.request(createMockRequest(ANALYSIS_PATH))

    expect(response.status).toBe(400)
    expect(mockGetFullPRAnalysis).not.toHaveBeenCalled()
  })

  it('should propagate GitHub error status instead of 200', async () => {
    mockGetFullPRAnalysis.mockResolvedValueOnce(mockErrorResponses.notFound)

    const response = await app.request(createMockRequest(ANALYSIS_PATH, mockPRUrls.validPR))

    expect(response.status).toBe(404)
  })

  it('should return 400 with the message for a PR with too many files (S6-T13)', async () => {
    mockGetFullPRAnalysis.mockResolvedValueOnce(mockErrorResponses.tooManyFiles)

    const response = await app.request(createMockRequest(ANALYSIS_PATH, mockPRUrls.validPR))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: mockErrorResponses.tooManyFiles.error })
  })
})
