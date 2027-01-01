/**
 * What the API server answers besides a normal GET (S6-T17, #109): HEAD, other methods, unknown
 * paths and unexpected errors. Every error is JSON with an `error` message, which is what
 * app/components/_lib/api.ts reads. In production, Caddy lets only GET and HEAD through (S7-T19),
 * so the rest is a second line.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mockPRAnalysisSuccess,
  mockPRMetadataSuccess,
  mockPRUrls,
} from '@/lib/__tests__/fixtures/api-response'
import { app } from '../app'
import { createMockRequest } from './test-utils'

const { mockGetPRMetadata, mockGetFullPRAnalysis, mockGetAskClaudePrompt } = vi.hoisted(() => ({
  mockGetPRMetadata: vi.fn(),
  mockGetFullPRAnalysis: vi.fn(),
  mockGetAskClaudePrompt: vi.fn(),
}))

vi.mock('@/lib/github/pr-metadata/get', () => ({
  getPRMetadata: mockGetPRMetadata,
  getFullPRAnalysis: mockGetFullPRAnalysis,
}))
vi.mock('@/lib/github/pr-metadata/ask-claude', () => ({
  getAskClaudePrompt: mockGetAskClaudePrompt,
}))

const ASK_CLAUDE_PROMPT = { prompt: 'p', promptBytes: 1, promptChars: 1, promptVersion: '7' }

const PR_QUERY = `?url=${encodeURIComponent(mockPRUrls.validPR)}`
const PATHS = ['/api/pr', '/api/pr/analysis', '/api/pr/ask-claude', '/health']

beforeEach(() => {
  mockGetPRMetadata.mockResolvedValue(mockPRMetadataSuccess)
  mockGetFullPRAnalysis.mockResolvedValue(mockPRAnalysisSuccess)
  mockGetAskClaudePrompt.mockResolvedValue(ASK_CLAUDE_PROMPT)
})

afterEach(() => {
  vi.resetAllMocks()
  vi.restoreAllMocks()
})

describe('API server', () => {
  it.each(PATHS)('answers HEAD %s like a GET, without a body', async (path) => {
    const get = await app.request(path + PR_QUERY)
    const head = await app.request(path + PR_QUERY, { method: 'HEAD' })

    expect(head.status).toBe(200)
    expect(head.headers.get('content-type')).toBe(get.headers.get('content-type'))
    expect(await head.text()).toBe('')
  })

  it.each(
    PATHS.flatMap((path) =>
      ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].map((method) => [method, path]),
    ),
  )('refuses %s %s with a 405, without calling GitHub', async (method, path) => {
    const response = await app.request(path + PR_QUERY, { method })

    expect(response.status).toBe(405)
    expect(await response.json()).toEqual({ error: expect.stringMatching(/\S/) })
    expect(mockGetPRMetadata).not.toHaveBeenCalled()
    expect(mockGetFullPRAnalysis).not.toHaveBeenCalled()
    expect(mockGetAskClaudePrompt).not.toHaveBeenCalled()
  })

  it.each([
    ['GET', '/api/nope'],
    ['GET', '/'],
    ['POST', '/api/nope'],
  ])('answers %s %s with a 404 as JSON', async (method, path) => {
    const response = await app.request(path, { method })

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })

  it.each([
    ['/api/pr', mockGetPRMetadata],
    ['/api/pr/analysis', mockGetFullPRAnalysis],
    ['/api/pr/ask-claude', mockGetAskClaudePrompt],
  ])(
    'answers an unexpected error in %s with a 500, and only logs the details',
    async (path, mock) => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      const error = new Error('internal details')
      mock.mockRejectedValue(error)

      const response = await app.request(createMockRequest(path, mockPRUrls.validPR))
      const body = await response.text()

      expect(response.status).toBe(500)
      expect(JSON.parse(body)).toEqual({ error: expect.stringMatching(/\S/) })
      expect(body).not.toContain('internal details')
      expect(log).toHaveBeenCalledWith(expect.any(String), error)
    },
  )
})
