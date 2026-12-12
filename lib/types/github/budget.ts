/** GitHub's own count for our token, from the latest response. */
export interface GitHubBudget {
  remaining: number
  resetAt: number // When GitHub resets the count, in ms since the epoch.
}
