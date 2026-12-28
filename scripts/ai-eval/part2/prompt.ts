// The eval's prompt is lib/llm/prompt.ts, which "Ask Claude" also sends (S7-T1); the eval names
// its per-area cap in the instructions and records the version with each answer.
import { PROMPT_VERSION } from '@/lib/llm/prompt'

/** Changes whenever the instructions change; part of each experiment's name. */
export const EVAL_PROMPT_VERSION = PROMPT_VERSION
