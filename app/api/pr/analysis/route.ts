import type { NextRequest } from "next/server";
import { ERROR_MESSAGES } from "@/lib/constants";
import { getFullPRAnalysis } from "@/lib/github/pr-metadata/get";
import { methodNotAllowedResponse } from "@/lib/response";
import { toRouteResponse } from "../../_lib/github/response";
import { checkRateLimit } from "../../_lib/rate-limit";
import { getPRUrlParam } from "../../_lib/request";

export async function GET(request: NextRequest) {
  const parsed = getPRUrlParam(request);
  if (parsed instanceof Response) {
    return parsed;
  }

  const rateLimited = checkRateLimit(request);
  if (rateLimited) {
    return rateLimited;
  }

  const { owner, repo, prNumber } = parsed;
  const result = await getFullPRAnalysis(owner, repo, prNumber);

  return toRouteResponse(result);
}

export async function POST() {
  return methodNotAllowedResponse(ERROR_MESSAGES.GET_EXPECTED);
}
