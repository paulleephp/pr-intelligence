/**
 * How assess (lib/llm/claude.ts) maps a failed Claude call to an error kind (S7-T2,
 * lib/llm/errors.ts), and what it logs. The real SDK turns each stubbed HTTP response into its
 * typed error class, as it would in the browser.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assess } from '@/lib/llm/claude'
import { API_KEY, apiError, PAYLOAD, spyOnConsole, stubFetch } from './fixtures/llm'

const run = () => assess({ payload: PAYLOAD, apiKey: API_KEY })

beforeEach(() => {
  spyOnConsole()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('assess error kinds', () => {
  it.each([
    [401, 'authentication_error', undefined, 'invalid-key'],
    [429, 'rate_limit_error', undefined, 'rate-limited'],
    // A 429 with a spend-limit code is the account's cap, not a rate limit (both extend RateLimitError).
    [429, 'rate_limit_error', 'enforced_spend_limit_reached', 'usage-limit'],
    [429, 'rate_limit_error', 'contract_spend_limit_reached', 'usage-limit'],
    [402, 'billing_error', undefined, 'usage-limit'],
    [402, 'billing_error', 'linked_organization_spend_limit_reached', 'usage-limit'],
    [403, 'permission_error', undefined, 'usage-limit'],
    [404, 'not_found_error', undefined, 'usage-limit'],
    [400, 'invalid_request_error', undefined, 'provider-error'],
    [500, 'api_error', undefined, 'provider-error'],
    [529, 'overloaded_error', undefined, 'provider-error'],
  ])('maps HTTP %i %s (error code %s) to %s', async (status, type, errorCode, kind) => {
    const fetchMock = stubFetch(apiError(status, type, errorCode))

    expect(await run()).toEqual({ ok: false, error: kind })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  // The SDK retries a connection error itself (twice, with backoff), then throws APIConnectionError.
  it('maps a connection failure to network', async () => {
    vi.useFakeTimers()
    const fetchMock = stubFetch(new TypeError('Failed to fetch'))

    const result = run()
    await vi.runAllTimersAsync()

    expect(await result).toEqual({ ok: false, error: 'network' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('maps an error that is not from the SDK to provider-error', async () => {
    stubFetch(new Response('<html>Bad gateway</html>', { status: 200 }))

    expect(await run()).toEqual({ ok: false, error: 'provider-error' })
  })
})

describe('assess with an empty key', () => {
  it.each(['', '   ', '\n\t'])('returns invalid-key for %j without a request', async (apiKey) => {
    const fetchMock = stubFetch(apiError(500, 'api_error'))

    expect(await assess({ payload: PAYLOAD, apiKey })).toEqual({ ok: false, error: 'invalid-key' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('what a failure logs', () => {
  it('logs only the kind and the HTTP status', async () => {
    stubFetch(apiError(429, 'rate_limit_error'))
    const errorSpy = vi.mocked(console.error)

    await run()

    expect(errorSpy).toHaveBeenCalledTimes(1)
    expect(errorSpy.mock.calls[0]?.slice(1)).toEqual([{ kind: 'rate-limited', status: 429 }])
  })

  it('logs a connection failure without a status', async () => {
    vi.useFakeTimers()
    stubFetch(new TypeError('Failed to fetch'))
    const errorSpy = vi.mocked(console.error)

    const result = run()
    await vi.runAllTimersAsync()
    await result

    expect(errorSpy.mock.calls[0]?.slice(1)).toEqual([{ kind: 'network' }])
  })
})
