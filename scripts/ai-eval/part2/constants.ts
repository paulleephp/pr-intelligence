// Part 2's settings. The run goes through `claude -p` on the user's Claude plan (S7.2-T13).

export const MODEL = 'claude-opus-5-5'
export const EFFORT = 'high'
/** Replaces Claude Code's coding prompt, so the call is close to a plain chat with Claude. */
export const NEUTRAL_SYSTEM_PROMPT = 'You are Claude, a helpful assistant.'
/** A call that takes longer than this is stopped and recorded as an error. */
export const CALL_TIMEOUT_MS = 5 * 60_000

/** Snippet width per run: ±5, ±15, then ±5 again to measure consistency. */
export const RUN_CONTEXT: Record<number, number> = { 1: 5, 2: 15, 3: 5 }

export const BRAINTRUST_PROJECT = 'pr-intelligence-ai-eval'
export const MAX_CONCURRENCY = 5

/** Claude Opus 5.5's list prices, in dollars per million tokens (the report's cost). */
export const PRICE_PER_MILLION = { input: 4, output: 20 }
