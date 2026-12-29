import type { ZodType } from 'zod'
import type { API_ENDPOINTS } from '@/lib/api-constants'
import type { AskClaudePromptResponse, AskClaudeReason } from '@/lib/types/llm/ask-claude'

export type ApiEndpoint = (typeof API_ENDPOINTS)[keyof typeof API_ENDPOINTS]

export interface ApiResult<T> {
  data: T | null
  error: string | null
  ok: boolean
}

/** The "Ask Claude" prompt, or a failure; a refusal also says why (S7-T4 shows its own copy). */
export interface AskClaudePromptResult extends ApiResult<AskClaudePromptResponse> {
  reason?: AskClaudeReason
}

export type ResponseSchema<T> = ZodType<T>

export interface ApiRequestOptions {
  signal?: AbortSignal
}
