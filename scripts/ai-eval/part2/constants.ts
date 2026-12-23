// Part 2's settings. The request settings are #205's (lib/llm/constants.ts on the S7-T2 branch).

export const MODEL = 'claude-opus-5-5'
export const EFFORT = 'high'
export const MAX_TOKENS = 16_000
/** On a policy decline the API reruns the request on a fallback model in the same call. */
export const FALLBACK_BETA = 'server-side-fallback-2026-07-01'

/** Snippet width per run: ±5, ±15, then ±5 again to measure consistency. */
export const RUN_CONTEXT: Record<number, number> = { 1: 5, 2: 15, 3: 5 }

export const BRAINTRUST_PROJECT = 'pr-intelligence-ai-eval'
export const MAX_CONCURRENCY = 5

/** Claude Opus 5.5's list prices, in dollars per million tokens. */
export const PRICE_PER_MILLION = { input: 4, output: 20 }
/** Thinking plus an answer of at most 80 words; a generous guess, as output can't be counted ahead. */
export const OUTPUT_TOKENS_PER_CASE = 3_000
