// GET /api/pr/ask-claude?url=<PR URL> (S7-T3): the "Ask Claude" prompt, built on our server.
// Same limits as the analysis route. Nothing here is cached: the prompt holds the PR's code.
import { HTTP_STATUS } from '@/lib/constants'
import { getAskClaudePrompt } from '@/lib/github/pr-metadata/ask-claude'
import { ASK_CLAUDE_REFUSALS } from '@/lib/llm/constants'
import type { AskClaudeReason, AskClaudeRefusalBody } from '@/lib/types/llm/ask-claude'
import { checkGitHubBudget } from '../lib/github/budget'
import { toRouteResponse } from '../lib/github/response'
import { checkRateLimit } from '../lib/rate-limit'
import { getPRUrlParam } from '../lib/request'

const NO_STORE = 'no-store'

// A private repository, nothing to send or a prompt over the limit: a 400 the page can tell apart.
const refusalResponse = (reason: AskClaudeReason): Response => {
  const body: AskClaudeRefusalBody = { error: ASK_CLAUDE_REFUSALS[reason], reason }
  return Response.json(body, { status: HTTP_STATUS.BAD_REQUEST })
}

const respond = async (request: Request): Promise<Response> => {
  const parsed = getPRUrlParam(request)
  if (parsed instanceof Response) return parsed

  const rateLimited = checkRateLimit(request)
  if (rateLimited) return rateLimited

  const overBudget = checkGitHubBudget()
  if (overBudget) return overBudget

  const { owner, repo, prNumber } = parsed
  const result = await getAskClaudePrompt(owner, repo, prNumber)
  if ('reason' in result) return refusalResponse(result.reason)

  return toRouteResponse(result)
}

export async function GET(request: Request): Promise<Response> {
  const response = await respond(request)
  response.headers.set('Cache-Control', NO_STORE)
  return response
}
