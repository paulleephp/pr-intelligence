// "Ask Claude" limits the page also shows or uses (S7-T1, S7-T4; the user, 2026-12-28). Shared, so
// the frontend never imports lib/llm (S8-C6); lib/llm/constants.ts re-exports them.

/** At most this many findings of one rule go into the prompt, spread across files. */
export const MAX_FINDINGS_PER_RULE = 3

/** A prompt over this many UTF-8 bytes isn't offered, and nothing is trimmed to fit. */
export const MAX_PROMPT_BYTES = 50_000

/** Up to about this many characters the prompt goes in the Claude link (`q=`). */
export const MAX_LINK_CHARS = 14_000
