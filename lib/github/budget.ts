import { MS_PER_SECOND } from '@/lib/constants'
import type { GitHubBudget } from '@/lib/types/github/budget'
import type { GitHubResponseHeaders } from '@/lib/types/github/errors'
import {
  GITHUB_BUDGET_RESERVE,
  GITHUB_RATE_LIMIT_REMAINING_HEADER,
  GITHUB_RATE_LIMIT_RESET_HEADER,
  GITHUB_RETRY_AFTER_HEADER,
} from './constants'

// GitHub's count for our token, not one of our own: it includes calls made outside the site.
// Kept in memory only; nothing is logged per request.
let budget: GitHubBudget | null = null
let tripped = false

const toNumber = (value: string | number | undefined): number | null => {
  const parsed = Number(value)
  return value === undefined || value === '' || !Number.isFinite(parsed) ? null : parsed
}

/** Keeps GitHub's latest count. Called for every GitHub response, including errors. */
export const recordGitHubBudget = (headers: GitHubResponseHeaders | undefined): void => {
  const remaining = toNumber(headers?.[GITHUB_RATE_LIMIT_REMAINING_HEADER])
  const resetSeconds = toNumber(headers?.[GITHUB_RATE_LIMIT_RESET_HEADER])
  if (remaining === null || resetSeconds === null) {
    return
  }

  budget = { remaining, resetAt: resetSeconds * MS_PER_SECOND }
}

/**
 * Returns 0 if a GitHub call may go ahead, or the seconds until GitHub's reset if the count is
 * below the reserve. Before the first GitHub response, and once the reset has passed, calls go
 * ahead. Concurrent requests may overshoot the reserve by a few calls; that's fine.
 */
export const secondsUntilGitHubBudget = (now: number = Date.now()): number => {
  const blocked =
    budget !== null && budget.remaining < GITHUB_BUDGET_RESERVE && budget.resetAt > now
  if (blocked !== tripped) {
    tripped = blocked
    const reset = new Date(budget?.resetAt ?? now).toISOString()
    console.warn(
      blocked ? `GitHub budget below reserve until ${reset}` : 'GitHub budget available again',
    )
  }
  return blocked && budget ? Math.ceil((budget.resetAt - now) / MS_PER_SECOND) : 0
}

/** The wait GitHub asks for on a rate-limit error: its retry-after, or the time to its reset. */
export const gitHubRetryAfter = (
  headers: GitHubResponseHeaders | undefined,
  now: number = Date.now(),
): number | undefined => {
  const retryAfter = toNumber(headers?.[GITHUB_RETRY_AFTER_HEADER])
  if (retryAfter !== null) {
    return Math.max(1, Math.ceil(retryAfter))
  }

  const resetSeconds = toNumber(headers?.[GITHUB_RATE_LIMIT_RESET_HEADER])
  if (resetSeconds === null) return undefined

  const nowSeconds = now / MS_PER_SECOND
  return Math.max(1, Math.ceil(resetSeconds - nowSeconds))
}
