import { HTTP_STATUS } from '@/lib/constants'
import type { ServerResponse } from '@/lib/types/pr/metadata'
import {
  badRequestResponse,
  forbiddenResponse,
  notFoundResponse,
  rateLimitResponse,
  serverErrorResponse,
  successResponse,
  unauthorizedResponse,
} from '../response'

export const toRouteResponse = <T extends object>(result: ServerResponse<T>): Response => {
  if (!('error' in result)) {
    return successResponse(result)
  }

  if (result.status === HTTP_STATUS.BAD_REQUEST) {
    return badRequestResponse(result.error)
  }

  if (result.status === HTTP_STATUS.UNAUTHORIZED) {
    return unauthorizedResponse(result.error)
  }

  if (result.status === HTTP_STATUS.FORBIDDEN) {
    return forbiddenResponse(result.error)
  }

  if (result.status === HTTP_STATUS.NOT_FOUND) {
    return notFoundResponse(result.error)
  }

  if (result.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
    return rateLimitResponse(result.error, result.retryAfter)
  }

  return serverErrorResponse(result.error)
}
