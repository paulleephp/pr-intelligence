import type { AssessErrorKind } from '@/lib/types/llm/claude'
import type { AnthropicClass, AssessErrorLog } from '@/lib/types/llm/errors'

// Anthropic capped or restricted the request for the key's account (S7-T2 `usage-limit`):
// a spend limit (429 with an error code, so before RateLimitError), billing or credit (402),
// an account or workspace not allowed (403), or the model not available to it (404: our model
// id is fixed, so a 404 means the organization can't use it).
const isUsageLimit = (error: unknown, Sdk: AnthropicClass): boolean =>
  error instanceof Sdk.EnforcedSpendLimitReachedError ||
  error instanceof Sdk.ContractSpendLimitReachedError ||
  error instanceof Sdk.PaymentRequiredError ||
  error instanceof Sdk.PermissionDeniedError ||
  error instanceof Sdk.NotFoundError

/**
 * Maps an SDK error to what the page shows, by the SDK's typed classes, never the message.
 * A 401 for an organization that blocks browser requests (legacy ZDR, HIPAA) can only be told
 * apart by its message, so it shows as `invalid-key`.
 */
export const toErrorKind = (error: unknown, Sdk: AnthropicClass): AssessErrorKind => {
  if (error instanceof Sdk.APIConnectionError) return 'network'
  if (error instanceof Sdk.AuthenticationError) return 'invalid-key'
  if (isUsageLimit(error, Sdk)) return 'usage-limit'
  if (error instanceof Sdk.RateLimitError) return 'rate-limited'
  return 'provider-error'
}

/** Only the kind and the HTTP status: the error itself can carry the request. */
export const toErrorLog = (error: unknown, Sdk: AnthropicClass): AssessErrorLog => {
  const kind = toErrorKind(error, Sdk)
  const status = error instanceof Sdk.APIError ? error.status : undefined
  return status === undefined ? { kind } : { kind, status }
}
