import type { AiVerdictKind } from '@/lib/types/llm/claude'

/** The model the browser calls (SPRINT7.md "Claude call"). */
export const CLAUDE_MODEL = 'claude-opus-5-5'

/** Set explicitly: this model's default effort is `medium`. */
export const CLAUDE_EFFORT = 'high'

/** Room for about 15 verdicts of ~80 words each, well under the SDK's non-streaming limit. */
export const CLAUDE_MAX_TOKENS = 16_000

/** Server-side refusal fallback (beta): a declined request is retried on another model. */
export const SERVER_SIDE_FALLBACK_BETA = 'server-side-fallback-2026-07-01'

/** `"default"`: Anthropic picks the fallback model for the refusal's category. */
export const CLAUDE_FALLBACKS = 'default'

/** Invalid output is retried once, with the validation error in the prompt (S7-T2). */
export const INVALID_OUTPUT_ATTEMPTS = 2

export const AI_VERDICT_KINDS: readonly AiVerdictKind[] = [
  'confirmed',
  'likely-harmless',
  'worse-than-rule',
  'unclear',
]

export const STOP_REASON_REFUSAL = 'refusal'
export const STOP_REASON_END_TURN = 'end_turn'
export const TEXT_BLOCK = 'text'
