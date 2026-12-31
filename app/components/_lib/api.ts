import {
  API_ENDPOINTS,
  API_ERROR_MESSAGES,
  API_TIMEOUT_MS,
  JSON_CONTENT_TYPE,
} from '@/lib/api-constants'
import { askClaudePromptSchema, askClaudeRefusalBodySchema } from '@/lib/schemas/ask-claude'
import { errorBodySchema } from '@/lib/schemas/common'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'
import { prMetadataSchema } from '@/lib/schemas/pr-metadata'
import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { PRMetadata } from '@/types/pr/metadata'
import type {
  ApiEndpoint,
  ApiRequestOptions,
  ApiResult,
  AskClaudePromptResult,
  ResponseSchema,
} from '@/types/ui/api'

const failure = <T>(error: string): ApiResult<T> => ({ data: null, error, ok: false })

const buildSignal = (callerSignal?: AbortSignal): AbortSignal => {
  const timeoutSignal = AbortSignal.timeout(API_TIMEOUT_MS)
  return callerSignal ? AbortSignal.any([callerSignal, timeoutSignal]) : timeoutSignal
}

const toRequestError = (err: unknown): string => {
  if (err instanceof DOMException && err.name === 'TimeoutError') return API_ERROR_MESSAGES.TIMEOUT

  if (err instanceof DOMException && err.name === 'AbortError') return API_ERROR_MESSAGES.ABORTED

  if (err instanceof TypeError) return API_ERROR_MESSAGES.NETWORK

  return API_ERROR_MESSAGES.UNKNOWN
}

const readErrorMessage = (body: unknown): string | null => {
  const parsed = errorBodySchema.safeParse(body)
  return parsed.success ? parsed.data.error : null
}

const readJson = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes(JSON_CONTENT_TYPE)) return undefined

  return response.json()
}

// The response and its JSON body, or why the request failed.
type Fetched = { response: Response; body: unknown } | { error: string }

const requestPrData = async (
  endpoint: ApiEndpoint,
  url: string,
  { signal }: ApiRequestOptions,
): Promise<Fetched> => {
  const query = new URLSearchParams({ url })
  const requestUrl = `${endpoint}?${query}`
  const requestInit: RequestInit = {
    method: 'GET',
    headers: { Accept: JSON_CONTENT_TYPE },
    credentials: 'same-origin',
    signal: buildSignal(signal),
  }

  try {
    const response = await fetch(requestUrl, requestInit)
    const body = await readJson(response)
    return { response, body }
  } catch (err) {
    console.error(`Request to ${endpoint} failed:`, err)
    return { error: toRequestError(err) }
  }
}

const toResult = <T>(
  endpoint: ApiEndpoint,
  { response, body }: { response: Response; body: unknown },
  schema: ResponseSchema<T>,
): ApiResult<T> => {
  if (!response.ok) return failure(readErrorMessage(body) ?? API_ERROR_MESSAGES.UNKNOWN)

  if (body === undefined) return failure(API_ERROR_MESSAGES.NON_JSON)

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    console.error(`Unexpected response shape from ${endpoint}:`, parsed.error.issues)
    return failure(API_ERROR_MESSAGES.INVALID_SHAPE)
  }

  return { data: parsed.data, error: null, ok: true }
}

export async function fetchPrData<T>(
  endpoint: ApiEndpoint,
  url: string,
  schema: ResponseSchema<T>,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const fetched = await requestPrData(endpoint, url, options)
  if ('error' in fetched) return failure(fetched.error)

  return toResult(endpoint, fetched, schema)
}

export function fetchPrMetadata(
  url: string,
  options?: ApiRequestOptions,
): Promise<ApiResult<PRMetadata>> {
  return fetchPrData(API_ENDPOINTS.PR_METADATA, url, prMetadataSchema, options)
}

export function fetchPrAnalysis(
  url: string,
  options?: ApiRequestOptions,
): Promise<ApiResult<PRAnalysisResponse>> {
  return fetchPrData(API_ENDPOINTS.PR_ANALYSIS, url, prAnalysisResponseSchema, options)
}

/**
 * The "Ask Claude" prompt, built on the server (S7-T3); never cached. A refusal (400) also carries
 * its reason, for the page's own copy (S7-T4); left out when the body doesn't parse.
 */
export async function fetchAskClaudePrompt(
  url: string,
  options: ApiRequestOptions = {},
): Promise<AskClaudePromptResult> {
  const fetched = await requestPrData(API_ENDPOINTS.ASK_CLAUDE, url, options)
  if ('error' in fetched) return failure(fetched.error)

  const result = toResult(API_ENDPOINTS.ASK_CLAUDE, fetched, askClaudePromptSchema)
  if (result.ok) return result

  const refusal = askClaudeRefusalBodySchema.safeParse(fetched.body)
  if (!refusal.success) return result

  return { ...result, reason: refusal.data.reason }
}
