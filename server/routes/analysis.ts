import { getFullPRAnalysis } from '@/lib/github/pr-metadata/get'
import { checkGitHubBudget } from '../lib/github/budget'
import { toRouteResponse } from '../lib/github/response'
import { checkRateLimit } from '../lib/rate-limit'
import { getPRUrlParam } from '../lib/request'

export async function analysisRoute(request: Request) {
  const parsed = getPRUrlParam(request)
  if (parsed instanceof Response) {
    return parsed
  }

  const rateLimited = checkRateLimit(request)
  if (rateLimited) {
    return rateLimited
  }

  const overBudget = checkGitHubBudget()
  if (overBudget) {
    return overBudget
  }

  const { owner, repo, prNumber } = parsed
  const result = await getFullPRAnalysis(owner, repo, prNumber)

  return toRouteResponse(result)
}
