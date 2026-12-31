/**
 * fetchAskClaudePrompt (app/components/_lib/api.ts, S7-T3): the "Ask Claude" prompt for the page,
 * never cached by the server. A refusal's 400 also passes on its reason, so the page can show its
 * own copy (S7-T4); any other failure has none. fetch is stubbed. The route:
 * server/__tests__/api-ask-claude.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAskClaudePrompt } from '@/app/components/_lib/api'
import { API_ERROR_MESSAGES } from '@/lib/api-constants'
import { ASK_CLAUDE_REASONS } from '@/lib/types/llm/ask-claude'

const PR_URL = 'https://github.com/owner/repo/pull/123'
const PROMPT = { prompt: 'You are helping…', promptBytes: 18, promptChars: 16, promptVersion: '7' }
const REFUSED = 'No prompt for this PR.'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const mockFetch = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  mockFetch.mockReset()
})

describe('fetchAskClaudePrompt', () => {
  it('calls the Ask Claude endpoint with the PR URL as an encoded query param', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse(PROMPT))

    await fetchAskClaudePrompt(PR_URL)

    const [requestUrl, init] = mockFetch.mock.calls[0]
    expect(requestUrl).toBe(`/api/pr/ask-claude?url=${encodeURIComponent(PR_URL)}`)
    expect(init).toMatchObject({ method: 'GET', credentials: 'same-origin' })
  })

  it('returns the prompt, without a reason', async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse(PROMPT))

    expect(await fetchAskClaudePrompt(PR_URL)).toStrictEqual({
      data: PROMPT,
      error: null,
      ok: true,
    })
  })

  it("drops fields the prompt's schema doesn't define", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ ...PROMPT, findings: [] }))

    expect((await fetchAskClaudePrompt(PR_URL)).data).toStrictEqual(PROMPT)
  })

  it.each(ASK_CLAUDE_REASONS)('passes on the reason for %s with the message', async (reason) => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ error: REFUSED, reason }, 400))

    expect(await fetchAskClaudePrompt(PR_URL)).toStrictEqual({
      data: null,
      error: REFUSED,
      ok: false,
      reason,
    })
  })

  // Only a body that parses as a refusal has a reason; any other failure leaves it out.
  it.each<[string, Response]>([
    ['a 400 without one, such as too many files', jsonResponse({ error: REFUSED }, 400)],
    ['an unknown reason', jsonResponse({ error: REFUSED, reason: 'too-big' }, 400)],
    ['a GitHub error', jsonResponse({ error: REFUSED }, 404)],
  ])('gives no reason for %s, only the message', async (_, response) => {
    mockFetch.mockResolvedValueOnce(response)

    expect(await fetchAskClaudePrompt(PR_URL)).toStrictEqual({
      data: null,
      error: REFUSED,
      ok: false,
    })
  })

  it.each<[string, () => Promise<Response>, string]>([
    [
      'a 400 that is not JSON',
      async () => new Response('Bad Request', { status: 400 }),
      API_ERROR_MESSAGES.UNKNOWN,
    ],
    [
      'a 200 with the wrong shape',
      async () => jsonResponse({ ...PROMPT, prompt: '' }),
      API_ERROR_MESSAGES.INVALID_SHAPE,
    ],
    [
      'a network failure',
      async () => {
        throw new TypeError('fetch failed')
      },
      API_ERROR_MESSAGES.NETWORK,
    ],
  ])('gives no reason for %s', async (_, respond, error) => {
    mockFetch.mockImplementationOnce(respond)

    expect(await fetchAskClaudePrompt(PR_URL)).toStrictEqual({ data: null, error, ok: false })
  })
})
