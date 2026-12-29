import { Hono } from 'hono'
import { API_ENDPOINTS } from '@/lib/api-constants'
import { ERROR_MESSAGES } from '@/lib/constants'
import { methodNotAllowedResponse, notFoundResponse, serverErrorResponse } from '@/lib/response'
import { GET as getAnalysis } from './routes/analysis'
import { GET as getAskClaude } from './routes/ask-claude'
import { GET as getHealth } from './routes/health'
import { GET as getPR } from './routes/pr'

export const app = new Hono()

// The prompt holds the PR's code, so nothing on its path is stored: the route's answers, the 405
// below and app.onError's 500 alike.
app.use(API_ENDPOINTS.ASK_CLAUDE, async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
})

// Hono answers HEAD from these too.
app.get(API_ENDPOINTS.PR_METADATA, (c) => getPR(c.req.raw))
app.get(API_ENDPOINTS.PR_ANALYSIS, (c) => getAnalysis(c.req.raw))
app.get(API_ENDPOINTS.ASK_CLAUDE, (c) => getAskClaude(c.req.raw))
app.get('/health', () => getHealth())

// Any other method on a path above. Without this, Hono answers 404.
const ROUTED_PATHS = [
  API_ENDPOINTS.PR_METADATA,
  API_ENDPOINTS.PR_ANALYSIS,
  API_ENDPOINTS.ASK_CLAUDE,
  '/health',
]
for (const path of ROUTED_PATHS) {
  app.all(path, () => methodNotAllowedResponse(ERROR_MESSAGES.GET_EXPECTED))
}

app.notFound(() => notFoundResponse(ERROR_MESSAGES.NOT_FOUND))

app.onError((error) => {
  console.error('Unhandled error in a route:', error)
  return serverErrorResponse(ERROR_MESSAGES.INTERNAL_ERROR)
})
