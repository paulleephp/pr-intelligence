import { getFullPRAnalysis } from "@/lib/github/pr-metadata/get";
import { toRouteResponse } from "../lib/github/response";
import { checkRateLimit } from "../lib/rate-limit";
import { getPRUrlParam } from "../lib/request";

export async function GET(request: Request) {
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
