import type { NextRequest, NextResponse } from "next/server";
import { ERROR_MESSAGES } from "@/lib/constants";
import { countRequest } from "@/lib/rate-limit";
import { rateLimitResponse } from "@/lib/response";
import { getVisitorKey } from "@/lib/visitor";

/** Counts the request. Returns the 429 to send if the visitor is over the limit, otherwise null. */
export const checkRateLimit = (request: NextRequest): NextResponse | null => {
  const visitor = getVisitorKey(request.headers.get("x-forwarded-for"));
  if (!visitor) {
    return null;
  }

  const retryAfter = countRequest(visitor);
  return retryAfter > 0 ? rateLimitResponse(ERROR_MESSAGES.TOO_MANY_REQUESTS, retryAfter) : null;
};
