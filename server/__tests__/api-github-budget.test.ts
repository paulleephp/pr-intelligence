/**
 * The overall GitHub budget on the API routes (S7-T20): once GitHub's count for our token drops
 * below GITHUB_BUDGET_RESERVE, the PR routes answer 429 "busy" with Retry-After until GitHub's reset,
 * without calling GitHub. The per-visitor limit (api-rate-limit.test.ts) is checked first. The
 * budget's own logic: lib/__tests__/github.budget.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mockPRAnalysisSuccess,
  mockPRMetadataSuccess,
  mockPRUrls,
} from '@/lib/__tests__/fixtures/api-response'
import { RATE_LIMIT } from '@/lib/constants'
import { GITHUB_BUDGET_RESERVE } from '@/lib/github/constants'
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

// Fresh modules per test: the budget and the per-visitor counts are module state.
let app: typeof import('../app').app
let budget: typeof import('@/lib/github/budget')

const NOW = Date.UTC(2026, 11, 12, 10, 0, 0)
const BUSY = { error: 'PR Intelligence is busy right now. Try again in about 5 minutes.' }

/** GitHub's count as the latest response would give it, resetting in 5 minutes. */
const githubSays = (remaining: number) =>
  budget.recordGitHubBudget({
    'x-ratelimit-remaining': String(remaining),
    'x-ratelimit-reset': String(NOW / 1000 + 300),
  })

const githubCalls = () =>
  mockGetPRMetadata.mock.calls.length +
  mockGetFullPRAnalysis.mock.calls.length +
  mockGetAskClaudePrompt.mock.calls.length

const get = (path: string, ip?: string, url: string = mockPRUrls.validPR) =>
  app.request(createMockRequest(path, url, ip ? { 'x-forwarded-for': ip } : {}))

const ROUTES = ['/api/pr', '/api/pr/analysis', '/api/pr/ask-claude']

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW })
  vi.resetModules()
  ;({ app } = await import('../app'))
  budget = await import('@/lib/github/budget')
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  mockGetPRMetadata.mockReset().mockResolvedValue(mockPRMetadataSuccess)
  mockGetFullPRAnalysis.mockReset().mockResolvedValue(mockPRAnalysisSuccess)
  mockGetAskClaudePrompt.mockReset().mockResolvedValue(ASK_CLAUDE_PROMPT)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('GitHub budget on the API routes', () => {
  it.each(ROUTES)('refuses %s below the reserve, without calling GitHub', async (path) => {
    githubSays(GITHUB_BUDGET_RESERVE - 1)

    const response = await get(path)

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('300')
    expect(await response.json()).toEqual(BUSY)
    expect(githubCalls()).toBe(0)
  })

  it('counts down the wait in Retry-After and the message', async () => {
    githubSays(0)
    vi.advanceTimersByTime(200_500)

    const response = await get('/api/pr')

    expect(response.headers.get('retry-after')).toBe('100')
    expect(await response.json()).toEqual({
      error: 'PR Intelligence is busy right now. Try again in about 2 minutes.',
    })
  })

  it.each(ROUTES)('lets %s through before any GitHub response', async (path) => {
    expect((await get(path)).status).toBe(200)
    expect(githubCalls()).toBe(1)
  })

  it.each(ROUTES)('lets %s through at the reserve', async (path) => {
    githubSays(GITHUB_BUDGET_RESERVE)

    expect((await get(path)).status).toBe(200)
  })

  it.each(ROUTES)("lets %s through again once GitHub's reset has passed", async (path) => {
    githubSays(0)
    vi.advanceTimersByTime(299_999)
    expect((await get(path)).status).toBe(429)

    vi.advanceTimersByTime(1)
    expect((await get(path)).status).toBe(200)
    expect(githubCalls()).toBe(1)
  })

  it('checks the per-visitor limit first, so a refused request still counts for the visitor', async () => {
    const ip = '203.0.113.7'
    githubSays(0)
    for (let i = 0; i < RATE_LIMIT.MAX_REQUESTS; i++) {
      expect(await (await get('/api/pr', ip)).json()).toEqual(BUSY)
    }

    const refused = await get('/api/pr', ip)

    expect(refused.status).toBe(429)
    expect(refused.headers.get('retry-after')).toBe('60')
    expect(await refused.json()).toEqual({
      error: 'Too many requests. Please wait a minute and try again.',
    })
  })

  it('still answers an invalid URL with 400 below the reserve', async () => {
    githubSays(0)

    expect((await get('/api/pr', undefined, mockPRUrls.invalidDomain)).status).toBe(400)
  })

  it("leaves /health alone below the reserve, and /health doesn't change the budget", async () => {
    githubSays(0)

    expect((await app.request('/health')).status).toBe(200)
    expect((await get('/api/pr')).status).toBe(429)
  })
})
