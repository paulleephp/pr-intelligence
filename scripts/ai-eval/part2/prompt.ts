// The eval's prompt is lib/llm/prompt.ts, shared with "Ask Claude" (S7-T1). The eval asks for a
// JSON answer to score, names its per-area cap and records the version with each answer.
import { PROMPT_VERSIONS } from '@/lib/llm/prompt'

/** Changes whenever the instructions change; part of each experiment's name. */
export const EVAL_PROMPT_VERSION = PROMPT_VERSIONS.json
