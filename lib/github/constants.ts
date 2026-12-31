export const GITHUB_API_VERSION = '2026-03-10'

export const CHANGED_FILES_PER_PAGE = 100

/** PRs with more files are refused, because every page of files costs a GitHub request. */
export const MAX_CHANGED_FILES = 300

/** The repository website is shown as a link only with one of these protocols (S7-T8). */
export const WEBSITE_PROTOCOLS = ['http:', 'https:']

// Lives in shared code (S8-C6); the GitHub client keeps importing it from here.
export { PR_STATUS_MAP } from '@/lib/shared/pr-status'

export const GITHUB_RATE_LIMIT_REMAINING_HEADER = 'x-ratelimit-remaining'
export const GITHUB_RATE_LIMIT_RESET_HEADER = 'x-ratelimit-reset'
export const GITHUB_RETRY_AFTER_HEADER = 'retry-after'
export const GITHUB_RATE_LIMIT_EXHAUSTED = '0'

/**
 * Requests left in the token's hour below which the site answers "busy" without calling GitHub.
 * Leaves room for calls made outside the site (the deploy check) and for analyses already
 * running: a PR's metadata takes 3 requests and its analysis up to 4.
 */
export const GITHUB_BUDGET_RESERVE = 500

export const GITHUB_ERROR_MESSAGES = {
  PR_NOT_FOUND: 'PR not found. Please verify the PR number is correct.',
  // Visitors see these, and the token isn't theirs, so they don't mention it.
  BAD_TOKEN: 'PR Intelligence is having a problem right now. Please try again later.',
  RATE_LIMIT: 'PR Intelligence is busy right now. Try again in a few minutes.',
  FORBIDDEN:
    "GitHub won't let PR Intelligence read this repository. Its owner may limit outside access.",
  FETCH_FAILED: 'Failed to fetch PR data',
  TOO_MANY_FILES: `This PR has more than ${MAX_CHANGED_FILES} changed files, which is too many to analyze.`,
} as const

/** The busy message, with the wait rounded up to whole minutes. */
export const busyMessage = (retryAfterSeconds: number): string => {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60))
  const unit = minutes === 1 ? 'minute' : 'minutes'
  return `PR Intelligence is busy right now. Try again in about ${minutes} ${unit}.`
}
