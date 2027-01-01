/**
 * The limit per visitor on the API routes (S6-T12, #91): so many requests a minute, counted together
 * across the PR routes. Over it, the visitor gets a 429 and GitHub isn't called. The minute starts at a
 * visitor's first request. How a visitor is recognised: visitor.test.ts; the limit's value and how
 * many visitors are kept: rate-limit.test.ts (both in lib/__tests__).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  mockPRAnalysisSuccess,
  mockPRMetadataSuccess,
  mockPRUrls,
} from '@/lib/__tests__/fixtures/api-response'
import { RATE_LIMIT } from '@/lib/constants'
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

// Fresh modules per test. The counts last as long as the module, but the fake clock starts again at 0
// for each test, so counts left by another test would end at the wrong time.
let app: typeof import('../app').app

const LIMIT = RATE_LIMIT.MAX_REQUESTS
const ANALYSES = LIMIT / 2 // the page makes two requests for each

const githubCalls = () =>
  mockGetPRMetadata.mock.calls.length +
  mockGetFullPRAnalysis.mock.calls.length +
  mockGetAskClaudePrompt.mock.calls.length

const metadata = (ip?: string, url: string = mockPRUrls.validPR) =>
  app.request(createMockRequest('/api/pr', url, ip ? { 'x-forwarded-for': ip } : {}))
const analysis = (ip?: string, url: string = mockPRUrls.validPR) =>
  app.request(createMockRequest('/api/pr/analysis', url, ip ? { 'x-forwarded-for': ip } : {}))
const askClaude = (ip?: string, url: string = mockPRUrls.validPR) =>
  app.request(createMockRequest('/api/pr/ask-claude', url, ip ? { 'x-forwarded-for': ip } : {}))

const post = (path: string, ip: string) =>
  app.request(path, { method: 'POST', headers: { 'x-forwarded-for': ip } })

/** The statuses of `times` requests to /api/pr, without repeats. */
const statusesOf = async (times: number, ip?: string) => {
  const statuses = new Set<number>()
  for (let i = 0; i < times; i++) {
    statuses.add((await metadata(ip)).status)
  }
  return [...statuses]
}

let lastVisitor = 0
const newVisitor = () => `203.0.113.${++lastVisitor}`

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  ;({ app } = await import('../app'))
  mockGetPRMetadata.mockReset().mockResolvedValue(mockPRMetadataSuccess)
  mockGetFullPRAnalysis.mockReset().mockResolvedValue(mockPRAnalysisSuccess)
  mockGetAskClaudePrompt.mockReset().mockResolvedValue(ASK_CLAUDE_PROMPT)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('API limit per visitor', () => {
  it.each([
    ['/api/pr', metadata],
    ['/api/pr/analysis', analysis],
    ['/api/pr/ask-claude', askClaude],
  ])(
    'allows requests up to the limit, then refuses %s without calling GitHub',
    async (_, route) => {
      const ip = newVisitor()
      for (let i = 0; i < ANALYSES; i++) {
        expect((await metadata(ip)).status).toBe(200)
        expect((await analysis(ip)).status).toBe(200)
      }
      expect(githubCalls()).toBe(LIMIT)

      const refused = await route(ip)

      expect(refused.status).toBe(429)
      expect(refused.headers.get('retry-after')).toBe('60')
      expect(await refused.json()).toEqual({
        error: 'Too many requests. Please wait a minute and try again.',
      })
      expect(githubCalls()).toBe(LIMIT)
    },
  )

  it("doesn't affect another visitor", async () => {
    const ip = newVisitor()
    expect(await statusesOf(LIMIT + 1, ip)).toEqual([200, 429])

    expect((await metadata(newVisitor())).status).toBe(200)
  })

  it('allows as many requests again once the minute is over', async () => {
    const ip = newVisitor()
    await statusesOf(LIMIT, ip)

    vi.advanceTimersByTime(59_999)
    expect((await metadata(ip)).status).toBe(429)

    vi.advanceTimersByTime(1)
    expect(await statusesOf(LIMIT, ip)).toEqual([200])
    expect((await metadata(ip)).status).toBe(429)
  })

  it("starts the minute at the first request, and refused requests don't extend it", async () => {
    const ip = newVisitor()
    await metadata(ip)
    vi.advanceTimersByTime(30_000)
    await statusesOf(LIMIT - 1, ip)

    expect((await metadata(ip)).headers.get('retry-after')).toBe('30')
    vi.advanceTimersByTime(29_500)
    // Rounded up: 0 would tell the visitor to try again at once.
    expect((await metadata(ip)).headers.get('retry-after')).toBe('1')
    vi.advanceTimersByTime(500)
    expect((await metadata(ip)).status).toBe(200)
  })

  it("doesn't count invalid URLs and other methods", async () => {
    const ip = newVisitor()
    for (let i = 0; i <= LIMIT; i++) {
      expect((await metadata(ip, mockPRUrls.invalidDomain)).status).toBe(400)
      expect((await analysis(ip, mockPRUrls.invalidDomain)).status).toBe(400)
      expect((await post('/api/pr', ip)).status).toBe(405)
      expect((await post('/api/pr/analysis', ip)).status).toBe(405)
    }

    expect(await statusesOf(LIMIT, ip)).toEqual([200])
  })

  // A HEAD request calls GitHub like a GET does.
  it('counts HEAD requests too', async () => {
    const ip = newVisitor()
    const path = `/api/pr?url=${encodeURIComponent(mockPRUrls.validPR)}`
    const init = { method: 'HEAD', headers: { 'x-forwarded-for': ip } }
    for (let i = 0; i < LIMIT; i++) {
      expect((await app.request(path, init)).status).toBe(200)
    }

    expect((await metadata(ip)).status).toBe(429)
  })

  it('still answers an invalid URL with 400 when the visitor is over the limit', async () => {
    const ip = newVisitor()
    await statusesOf(LIMIT, ip)

    expect((await metadata(ip, mockPRUrls.invalidDomain)).status).toBe(400)
    expect((await metadata(ip)).status).toBe(429)
  })

  // One connection usually has a whole /64, so it could use a new address for each request.
  it('counts IPv6 addresses in the same /64 together, and other networks apart', async () => {
    await statusesOf(ANALYSES, '2001:db8:1:2::1')
    await statusesOf(ANALYSES, '2001:db8:1:2:aaaa:bbbb:cccc:dddd')

    expect((await metadata('2001:db8:1:2::3')).status).toBe(429)
    expect((await metadata('2001:db8:1:3::1')).status).toBe(200)
  })

  // Production always has the header: Caddy sets it.
  it('has no limit without X-Forwarded-For', async () => {
    expect(await statusesOf(LIMIT * 2)).toEqual([200])
  })

  it('never logs anything, so no address ends up in the logs', async () => {
    const methods = ['log', 'info', 'warn', 'error', 'debug'] as const
    const spies = methods.map((method) => vi.spyOn(console, method).mockImplementation(() => {}))

    expect(await statusesOf(LIMIT + 1, newVisitor())).toEqual([200, 429])

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled()
    }
  })
})
