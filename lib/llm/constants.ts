// "Ask Claude" (S7-T1; the user, 2026-12-28) and the AI eval's Part 2 build the same message.
// These limits are the app's; the eval keeps its own cap (scripts/ai-eval/part2/constants.ts).

/** At most this many findings of one rule go into the prompt, spread across files. */
export const MAX_FINDINGS_PER_RULE = 3

/** A prompt over this many UTF-8 bytes isn't offered, and nothing is trimmed to fit. */
export const MAX_PROMPT_BYTES = 50_000

/** Up to about this many characters the prompt goes in the Claude link (`q=`). */
export const MAX_LINK_CHARS = 14_000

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
