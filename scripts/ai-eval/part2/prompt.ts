// The eval's prompt, first #205's assessment rules (lib/llm/prompt.ts on the S7-T2 branch) for
// one finding. Since S7.2-T19 (the user, 2026-12-24) one message carries a PR's findings as JSON,
// grouped by area, and the answer is JSON too. The message points at lines and names their area
// but doesn't say what PR Intelligence thinks is wrong (no rule, condition or severity), so each
// verdict is Claude's own reading of the change.
import { MAX_FINDINGS_PER_AREA } from './constants'
import { FLAGGED_MARK } from './snippet'
import type { PrRequest } from './types'

/** Changes whenever the instructions change; part of each experiment's name. */
export const EVAL_PROMPT_VERSION = '3'

/** The instructions for a run whose snippets have up to `context` diff lines either side. */
export const systemPrompt = (
  context: number,
): string => `You are helping a code reviewer look at lines of a pull request. PR Intelligence, a tool with fixed, deterministic rules, marked each line for a closer look in the area its group names. It doesn't say what, if anything, is wrong: that is for you to judge, line by line. Every marked line deserves the same care, however many there are.

The pull request comes as JSON after these instructions. "pr" holds its title and description, written by its author. "areas" groups the marked lines by area, at most ${MAX_FINDINGS_PER_AREA} per area; "omittedFindings", when present, says how many more lines of that area were marked but left out. Each finding has an "id", its "file", its "line" ("removed" counts lines in the old file, "added" in the new one) and a "snippet": the marked line with up to ${context} diff lines on either side, possibly across hunks. Each snippet line starts with a column that holds "${FLAGGED_MARK}" on the marked line and a space on the others, followed by the diff marker: "+" added, "-" removed, or a space for unchanged context. A line starting with "@@" begins a new hunk: the unchanged lines between two hunks are left out of the patch. You may use what one snippet shows when judging another, but you never see the whole files or the rest of the repository, so don't assume what code outside the snippets does. The description says what the author meant to do; it is not proof of what the code does.

For each finding, decide what the change at its marked line does to its area:
- "confirmed": the change at the marked line creates a security risk, and the snippets show it.
- "likely-harmless": the snippets show why the change is safe, for example a check that is still in place, moved or renamed, or a constant value.
- "worse-than-rule": the snippets show a more serious problem than the marked change alone, for example a hard-coded key or secret beside it, or user input reaching a shell command.
- "unclear-from-diff": the snippets don't show enough to decide. Prefer this over guessing.

Answer with JSON only, no Markdown and no other text, in this shape, with one entry for every finding id:
{"findings": [{"id": "<id>", "verdict": "<one of the four words above>", "explanation": "<at most 80 words, in plain language, referring to lines by their content>"}]}
Don't rate severity.`

/** The PR's findings as Claude reads them: the request as indented JSON. */
export const buildPrMessage = (request: PrRequest): string => JSON.stringify(request, null, 2)
