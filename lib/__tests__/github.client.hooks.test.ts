/**
 * lib/github/client.ts (S7-T20): Octokit hooks that pass every GitHub response's headers, from
 * successes and errors alike, to recordGitHubBudget. The budget itself: github.budget.test.ts.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockOctokit, mockHookAfter, mockHookError } = await vi.hoisted(
  () => import('./mocks/octokit'),
)

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

type Handler = (value: unknown) => unknown

let after: Handler
let onError: Handler
let budget: typeof import('@/lib/github/budget')

const NOW = Date.UTC(2026, 11, 12, 10, 0, 0)
const LOW = {
  'x-ratelimit-remaining': '0',
  'x-ratelimit-reset': String(NOW / 1000 + 300),
}

/** The handler client.ts registered on `request` with this mock. */
const handlerOf = (hook: typeof mockHookAfter): Handler => {
  expect(hook).toHaveBeenCalledTimes(1)
  const [name, handler] = hook.mock.calls[0]
  expect(name).toBe('request')
  return handler
}

/** What the error handler throws. */
const thrownBy = (error: unknown) => {
  try {
    onError(error)
  } catch (thrown) {
    return thrown
  }
  throw new Error('the error handler did not rethrow')
}

beforeEach(async () => {
  mockHookAfter.mockClear()
  mockHookError.mockClear()
  vi.resetModules()
  await import('@/lib/github/client')
  budget = await import('@/lib/github/budget')
  after = handlerOf(mockHookAfter)
  onError = handlerOf(mockHookError)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('client budget hooks', () => {
  it('records the headers of a successful response', () => {
    after({ status: 200, headers: LOW, data: {} })

    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(300)
  })

  it('records the headers of a failed response, then rethrows the same error', () => {
    const error = { status: 403, response: { status: 403, headers: LOW } }

    expect(thrownBy(error)).toBe(error)
    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(300)
  })

  it('rethrows an error with no response, recording nothing', () => {
    const error = new Error('Network error')

    expect(thrownBy(error)).toBe(error)
    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(0)
  })
})
