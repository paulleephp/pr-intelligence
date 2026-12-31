import { ERROR_MESSAGES, MS_PER_SECOND, RATE_LIMIT } from '@/lib/constants'
import type { RequestCount } from '@/lib/types/rate-limit'
import { rateLimitResponse } from './response'
import { getVisitorKey } from './visitor'

// Kept in memory only, and never logged: the keys are visitors' addresses.
// Every entry lasts equally long and is added at the end, so the first one always expires first.
const counts = new Map<string, RequestCount>()

const removeExpired = (now: number) => {
  for (const [key, { resetAt }] of counts) {
    if (resetAt > now) {
      return
    }

    counts.delete(key)
  }
}

const startCount = (key: string, now: number) => {
  if (counts.size >= RATE_LIMIT.MAX_VISITORS) {
    const [oldest] = counts.keys()
    counts.delete(oldest)
  }
  counts.set(key, { requests: 1, resetAt: now + RATE_LIMIT.WINDOW_MS })
}

/** Counts one request. Returns 0 if it's allowed, or the seconds to wait if the visitor is over the limit. */
export const countRequest = (key: string): number => {
  const now = performance.now() // Unlike Date.now(), not affected by changes to the server's clock.
  removeExpired(now)

  const count = counts.get(key)
  if (!count) {
    startCount(key, now)
    return 0
  }

  if (count.requests >= RATE_LIMIT.MAX_REQUESTS) {
    return Math.ceil((count.resetAt - now) / MS_PER_SECOND)
  }

  count.requests += 1
  return 0
}

/** Counts the request. Returns the 429 to send if the visitor is over the limit, otherwise null. */
export const checkRateLimit = (request: Request): Response | null => {
  const visitor = getVisitorKey(request.headers.get('x-forwarded-for'))
  if (!visitor) {
    return null
  }

  const retryAfter = countRequest(visitor)
  return retryAfter > 0 ? rateLimitResponse(ERROR_MESSAGES.TOO_MANY_REQUESTS, retryAfter) : null
}
