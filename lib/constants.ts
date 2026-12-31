export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  FORBIDDEN: 403,
  INTERNAL_SERVER_ERROR: 500,
  TOO_MANY_REQUESTS: 429,
  METHOD_NOT_ALLOWED: 405,
} as const

export const ERROR_MESSAGES = {
  NO_PR_URL: 'No PR URL provided',
  INVALID_PR_URL: 'Invalid GitHub URL format',
  INTERNAL_ERROR: 'Internal error. Please try again later.',
  POST_EXPECTED: 'POST endpoint expected for PR analysis',
  NOT_FOUND: 'Not found',
  GET_EXPECTED: 'GET endpoint expected for PR analysis',
  TOO_MANY_REQUESTS: 'Too many requests. Please wait a minute and try again.',
} as const

/** The limit per visitor, counted together across the API routes. */
export const RATE_LIMIT = {
  MAX_REQUESTS: 10, // 5 analyses: the page makes two requests for each.
  WINDOW_MS: 60_000,
  MAX_VISITORS: 10_000, // Keeps memory use small. Above it, the oldest count is dropped.
} as const

/** Milliseconds in a second: timestamps are in milliseconds, reset times in seconds. */
export const MS_PER_SECOND = 1_000
