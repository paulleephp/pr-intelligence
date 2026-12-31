// "Ask Claude" (S7-T1; the user, 2026-12-28) and the AI eval's Part 2 build the same message.
// These limits are the app's; the eval keeps its own cap (scripts/ai-eval/part2/constants.ts).

import { MAX_PROMPT_BYTES } from '@/lib/shared/ask-claude-limits'
import type { AskClaudeReason } from '@/lib/types/llm/ask-claude'

// The limits the page also needs live in shared code (S8-C6).
export {
  MAX_FINDINGS_PER_RULE,
  MAX_LINK_CHARS,
  MAX_PROMPT_BYTES,
} from '@/lib/shared/ask-claude-limits'

/** The PR description is cut at this many characters. */
export const MAX_DESCRIPTION_CHARS = 1_000

/** Diff lines either side of a marked line, at least, across hunks (prompt 6 was run at ±5). */
export const SNIPPET_CONTEXT = 5

/** How far an excerpt reaches inside the marked line's hunk and its neighbours (the user, 2026-12-24). */
export const IN_HUNK_REACH = 40

/** A PR's listed patches up to this many characters go whole (the user, 2026-12-24). */
export const WHOLE_PATCH_LIMIT = 20_000

/** Diff lines either side of a matching added line in another file. */
export const OTHER_FILE_CONTEXT = 3

/** At most this many lines of context per other file, and this many other files. */
export const MAX_OTHER_FILE_LINES = 40
export const MAX_OTHER_FILES = 10

/** At most this many files in the PR's file list. */
export const MAX_LISTED_FILES = 100

/** The longest explanation the prompts ask Claude for, in words. */
export const MAX_EXPLANATION_WORDS = 80

/** The route's message for each reason it builds no prompt (S7-T3). */
export const ASK_CLAUDE_REFUSALS: Readonly<Record<AskClaudeReason, string>> = {
  'private-repo': 'This PR is in a private repository, so no prompt is built for it.',
  'nothing-eligible': "None of this PR's findings can go in a prompt for Claude.",
  'too-large': `The prompt would be over ${MAX_PROMPT_BYTES / 1_000} KB, so it isn't offered.`,
}
