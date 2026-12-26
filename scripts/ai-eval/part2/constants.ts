// Part 2's settings. The run goes through `claude -p` on the user's Claude plan (S7.2-T13).

export const MODEL = 'claude-opus-5-5'
export const EFFORT = 'high'
/** Replaces Claude Code's coding prompt, so the call is close to a plain chat with Claude. */
export const NEUTRAL_SYSTEM_PROMPT = 'You are Claude, a helpful assistant.'
/** A call that takes longer than this is stopped and recorded as an error. */
export const CALL_TIMEOUT_MS = 5 * 60_000

/**
 * Snippet width per run: ±5, ±15, then ±5 again to measure consistency, then ±5 on prompt 6 to
 * compare with run 3, and ±5 on prompt 6 again for the findings that changed (user, 2026-12-25).
 */
export const RUN_CONTEXT: Record<number, number> = { 1: 5, 2: 15, 3: 5, 4: 5, 5: 5 }

export const BRAINTRUST_PROJECT = 'pr-intelligence-ai-eval'
export const MAX_CONCURRENCY = 5

/** At most this many findings of one area go into a PR's message (the user, 2026-12-24). */
export const MAX_FINDINGS_PER_AREA = 5
