import { secondsUntilGitHubBudget } from '@/lib/github/budget'
import { busyMessage } from '@/lib/github/constants'
import { rateLimitResponse } from '@/lib/response'

/** Returns the 429 to send if the token's GitHub budget is below the reserve, otherwise null. */
export const checkGitHubBudget = (): Response | null => {
  const retryAfter = secondsUntilGitHubBudget()
  return retryAfter > 0 ? rateLimitResponse(busyMessage(retryAfter), retryAfter) : null
}
