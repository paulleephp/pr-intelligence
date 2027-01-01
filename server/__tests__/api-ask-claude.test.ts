/**
 * GET /api/pr/ask-claude (S7-T3): the "Ask Claude" prompt, or a 400 that says why there is none.
 * Same URL, visitor and budget checks as the analysis route, and nothing it answers is cached: the
 * prompt holds the PR's code. Building the prompt: lib/__tests__/github.ask-claude-prompt.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockPRUrls } from '@/lib/__tests__/fixtures/api-response'
import { API_ENDPOINTS } from '@/lib/api-constants'
import { HTTP_STATUS, RATE_LIMIT } from '@/lib/constants'
import { GITHUB_BUDGET_RESERVE, GITHUB_ERROR_MESSAGES } from '@/lib/github/constants'
import { ASK_CLAUDE_REFUSALS } from '@/lib/llm/constants'
import { askClaudeRefusalBodySchema } from '@/lib/schemas/ask-claude'
import { ASK_CLAUDE_REASONS } from '@/lib/types/llm/ask-claude'
import { createMockRequest } from './test-utils'

const { mockGetAskClaudePrompt } = vi.hoisted(() => ({ mockGetAskClaudePrompt: vi.fn() }))

vi.mock('@/lib/github/pr-metadata/ask-claude', () => ({
  getAskClaudePrompt: mockGetAskClaudePrompt,
}))

// Fresh modules per test: the visitor counts and the GitHub budget are module state.
let app: typeof import('../app').app
let budget: typeof import('@/lib/github/budget')

const PROMPT = { prompt: 'You are helping…', promptBytes: 18, promptChars: 16, promptVersion: '7' }

const get = (url: string = mockPRUrls.validPR, headers: Record<string, string> = {}) =>
  app.request(createMockRequest(API_ENDPOINTS.ASK_CLAUDE, url, headers))

const expectNoStore = (response: Response) => {
  expect(response.headers.get('cache-control')).toBe('no-store')
}

beforeEach(async () => {
  vi.resetModules()
  ;({ app } = await import('../app'))
  budget = await import('@/lib/github/budget')
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  mockGetAskClaudePrompt.mockReset().mockResolvedValue(PROMPT)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GET /api/pr/ask-claude', () => {
  it('answers 200 with the prompt, never cached', async () => {
    const response = await get()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(PROMPT)
    expectNoStore(response)
    expect(mockGetAskClaudePrompt).toHaveBeenCalledWith('owner', 'repo', 123)
  })

  it.each(ASK_CLAUDE_REASONS)('answers 400 with the message and reason for %s', async (reason) => {
    mockGetAskClaudePrompt.mockResolvedValue({ reason })

    const response = await get()
    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body).toEqual({ error: ASK_CLAUDE_REFUSALS[reason], reason })
    expect(askClaudeRefusalBodySchema.safeParse(body).success).toBe(true)
    expectNoStore(response)
  })

  it.each([
    [HTTP_STATUS.BAD_REQUEST, GITHUB_ERROR_MESSAGES.TOO_MANY_FILES],
    [HTTP_STATUS.UNAUTHORIZED, GITHUB_ERROR_MESSAGES.BAD_TOKEN],
    [HTTP_STATUS.FORBIDDEN, GITHUB_ERROR_MESSAGES.FORBIDDEN],
    [HTTP_STATUS.NOT_FOUND, GITHUB_ERROR_MESSAGES.PR_NOT_FOUND],
  ])('passes a %i from GitHub on, without a reason and never cached', async (status, error) => {
    mockGetAskClaudePrompt.mockResolvedValue({ error, status })

    const response = await get()

    expect(response.status).toBe(status)
    expect(await response.json()).toEqual({ error })
    expectNoStore(response)
  })

  it("answers GitHub's rate limit with its wait as Retry-After, never cached", async () => {
    const error = GITHUB_ERROR_MESSAGES.RATE_LIMIT
    mockGetAskClaudePrompt.mockResolvedValue({ error, status: 429, retryAfter: 120 })

    const response = await get()

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('120')
    expectNoStore(response)
  })

  it.each([
    ['no url', undefined],
    ['an invalid url', mockPRUrls.invalidDomain],
  ])('answers 400 for %s without calling GitHub, never cached', async (_, url) => {
    const response = await app.request(createMockRequest(API_ENDPOINTS.ASK_CLAUDE, url))

    expect(response.status).toBe(400)
    expectNoStore(response)
    expect(mockGetAskClaudePrompt).not.toHaveBeenCalled()
  })

  it('refuses a visitor over the limit without calling GitHub, never cached', async () => {
    const visitor = { 'x-forwarded-for': '203.0.113.9' }
    for (let i = 0; i < RATE_LIMIT.MAX_REQUESTS; i++) await get(mockPRUrls.validPR, visitor)

    const refused = await get(mockPRUrls.validPR, visitor)

    expect(refused.status).toBe(429)
    expectNoStore(refused)
    expect(mockGetAskClaudePrompt).toHaveBeenCalledTimes(RATE_LIMIT.MAX_REQUESTS)
  })

  it('refuses below the GitHub budget without calling GitHub, never cached', async () => {
    budget.recordGitHubBudget({
      'x-ratelimit-remaining': String(GITHUB_BUDGET_RESERVE - 1),
      'x-ratelimit-reset': String(Math.ceil(Date.now() / 1000) + 300),
    })

    const response = await get()

    expect(response.status).toBe(429)
    expectNoStore(response)
    expect(mockGetAskClaudePrompt).not.toHaveBeenCalled()
  })
})

// The whole path is never cached, whatever answers: the route, the app's 405 or its 500.
describe('/api/pr/ask-claude, answered by the app', () => {
  it('answers HEAD like a GET, never cached', async () => {
    const path = `${API_ENDPOINTS.ASK_CLAUDE}?url=${encodeURIComponent(mockPRUrls.validPR)}`
    const response = await app.request(path, { method: 'HEAD' })

    expect(response.status).toBe(200)
    expectNoStore(response)
  })

  it('refuses another method with a 405, never cached', async () => {
    const response = await app.request(API_ENDPOINTS.ASK_CLAUDE, { method: 'POST' })

    expect(response.status).toBe(405)
    expectNoStore(response)
    expect(mockGetAskClaudePrompt).not.toHaveBeenCalled()
  })

  it('answers an unexpected error with a 500, never cached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetAskClaudePrompt.mockRejectedValue(new Error('internal details'))

    const response = await get()

    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain('internal details')
    expectNoStore(response)
  })

  // The header is set for this path only: the analysis route's 405 doesn't get it.
  it('leaves the other routes alone', async () => {
    const response = await app.request(API_ENDPOINTS.PR_ANALYSIS, { method: 'POST' })

    expect(response.headers.get('cache-control')).toBeNull()
  })
})

describe('ASK_CLAUDE_REFUSALS', () => {
  it('words the size limit as the 50 KB the route checks', () => {
    expect(ASK_CLAUDE_REFUSALS['too-large']).toContain('over 50 KB')
  })

  it('gives every reason a sentence of its own', () => {
    const messages = Object.values(ASK_CLAUDE_REFUSALS)

    expect(new Set(messages).size).toBe(ASK_CLAUDE_REASONS.length)
  })
})
