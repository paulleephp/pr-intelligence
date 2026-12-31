// GET /api/pr/ask-claude?url=<PR URL> (S7-T3): the "Ask Claude" prompt, built on our server.
// Same limits as the analysis route. server/app.ts marks every response on this path no-store.
import { HTTP_STATUS } from '@/lib/constants'
import { getAskClaudePrompt } from '@/lib/github/pr-metadata/ask-claude'
import { ASK_CLAUDE_REFUSALS } from '@/lib/llm/constants'
import type { AskClaudeReason, AskClaudeRefusalBody } from '@/lib/types/llm/ask-claude'
import { checkGitHubBudget } from '../lib/github/budget'
import { toRouteResponse } from '../lib/github/response'
import { checkRateLimit } from '../lib/rate-limit'
import { getPRUrlParam } from '../lib/request'

// A private repository, nothing to send or a prompt over the limit: a 400 the page can tell apart.
const refusalResponse = (reason: AskClaudeReason): Response => {
  const body: AskClaudeRefusalBody = { error: ASK_CLAUDE_REFUSALS[reason], reason }
  return Response.json(body, { status: HTTP_STATUS.BAD_REQUEST })
}

export async function askClaudeRoute(request: Request): Promise<Response> {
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
