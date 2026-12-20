/**
 * lib/github/budget.ts (S7-T20): GitHub's own count for our token, kept from the latest response.
 * Below GITHUB_BUDGET_RESERVE, and until GitHub's reset, the routes answer "busy" without calling
 * GitHub. The routes: server/__tests__/api-github-budget.test.ts; the client hooks that record the
 * count: github.client.hooks.test.ts. The count is module state, so each test loads a fresh module.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { busyMessage, GITHUB_BUDGET_RESERVE } from '@/lib/github/constants'

let budget: typeof import('@/lib/github/budget')

const NOW = Date.UTC(2026, 11, 12, 10, 0, 0)
/** x-ratelimit-reset is in seconds since the epoch. */
const resetIn = (seconds: number) => String(NOW / 1000 + seconds)
const headers = (remaining: number | string, reset: number | string = resetIn(600)) => ({
  'x-ratelimit-remaining': String(remaining),
  'x-ratelimit-reset': String(reset),
})

let warn: ReturnType<typeof vi.spyOn>

beforeEach(async () => {
  vi.resetModules()
  budget = await import('@/lib/github/budget')
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('secondsUntilGitHubBudget', () => {
  it('lets calls go ahead before any GitHub response', () => {
    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(0)
  })

  it.each([
    [GITHUB_BUDGET_RESERVE, 0],
    [GITHUB_BUDGET_RESERVE + 1, 0],
    [GITHUB_BUDGET_RESERVE - 1, 600],
    [0, 600],
  ])('with %i left, returns %i', (remaining, seconds) => {
    budget.recordGitHubBudget(headers(remaining))

    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(seconds)
  })

  it('rounds the wait up to whole seconds', () => {
    budget.recordGitHubBudget(headers(0, resetIn(120)))

    expect(budget.secondsUntilGitHubBudget(NOW + 500)).toBe(120)
    expect(budget.secondsUntilGitHubBudget(NOW + 119_001)).toBe(1)
  })

  it('lets calls go ahead again at and after the reset', () => {
    budget.recordGitHubBudget(headers(0, resetIn(120)))

    expect(budget.secondsUntilGitHubBudget(NOW + 120_000)).toBe(0)
    expect(budget.secondsUntilGitHubBudget(NOW + 3_600_000)).toBe(0)
  })

  it('uses the latest response', () => {
    budget.recordGitHubBudget(headers(10))
    budget.recordGitHubBudget(headers(4000))
    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(0)

    budget.recordGitHubBudget(headers(10))
    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(600)
  })

  it('reads numeric headers too', () => {
    budget.recordGitHubBudget({ 'x-ratelimit-remaining': 3, 'x-ratelimit-reset': NOW / 1000 + 60 })

    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(60)
  })
})

describe('recordGitHubBudget', () => {
  it.each([
    ['no headers', undefined],
    ['neither header', {}],
    ['only remaining', { 'x-ratelimit-remaining': '0' }],
    ['only reset', { 'x-ratelimit-reset': resetIn(600) }],
    ['an empty remaining', headers('')],
    ['a remaining that is not a number', headers('abc')],
    ['a reset that is not a number', headers(0, 'soon')],
  ])('ignores %s', (_, given) => {
    budget.recordGitHubBudget(given)

    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(0)
  })

  it('keeps the last good count when a later response has no headers', () => {
    budget.recordGitHubBudget(headers(0))
    budget.recordGitHubBudget({})

    expect(budget.secondsUntilGitHubBudget(NOW)).toBe(600)
  })
})

describe('logging', () => {
  it('warns once when the budget trips, with the reset time, and once when it clears', () => {
    budget.recordGitHubBudget(headers(0, resetIn(600)))
    budget.secondsUntilGitHubBudget(NOW)
    budget.secondsUntilGitHubBudget(NOW + 1000)

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenLastCalledWith(
      `GitHub budget below reserve until ${new Date(NOW + 600_000).toISOString()}`,
    )

    budget.secondsUntilGitHubBudget(NOW + 600_000)
    budget.secondsUntilGitHubBudget(NOW + 601_000)

    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenLastCalledWith('GitHub budget available again')
  })

  it('logs nothing while the budget stays available', () => {
    budget.recordGitHubBudget(headers(4000))
    budget.secondsUntilGitHubBudget(NOW)
    budget.secondsUntilGitHubBudget(NOW)

    expect(warn).not.toHaveBeenCalled()
  })
})

describe('gitHubRetryAfter', () => {
  it.each([
    ['retry-after', { 'retry-after': '30' }, 30],
    ['a fractional retry-after, rounded up', { 'retry-after': '1.2' }, 2],
    ['a retry-after of 0, raised to 1', { 'retry-after': '0' }, 1],
    ['a reset only', { 'x-ratelimit-reset': resetIn(300) }, 300],
    ['a reset already passed, raised to 1', { 'x-ratelimit-reset': resetIn(-60) }, 1],
    ['both: retry-after wins', { 'retry-after': '30', 'x-ratelimit-reset': resetIn(900) }, 30],
    ['neither', { 'x-ratelimit-remaining': '0' }, undefined],
    ['no headers', undefined, undefined],
  ])('gives %s', (_, given, seconds) => {
    expect(budget.gitHubRetryAfter(given, NOW)).toBe(seconds)
  })
})

describe('busyMessage', () => {
  it.each([
    [0, 'about 1 minute'],
    [30, 'about 1 minute'],
    [60, 'about 1 minute'],
    [61, 'about 2 minutes'],
    [3600, 'about 60 minutes'],
  ])('rounds %i seconds up to %s', (seconds, wait) => {
    expect(busyMessage(seconds)).toBe(`PR Intelligence is busy right now. Try again in ${wait}.`)
  })
})
