// The eval's prompt, first #205's assessment rules (lib/llm/prompt.ts on the S7-T2 branch) for
// one finding, plus the PR's title and description, in plain text as S7-T3 plans. The last
// paragraph, the verdict word on its own first line, is for the eval only, so answers can be
// scored without structured output.
import { FLAGGED_MARK } from './snippet'
import type { CaseInput } from './types'

/** Changes whenever the instructions change; part of each experiment's name. */
export const EVAL_PROMPT_VERSION = '2'

// S7.2-T19 (the user, 2026-12-24): the message points at a line and names its area, but doesn't
// say what PR Intelligence thinks is wrong (no rule, condition or severity), so the answer is
// Claude's own reading of the change.
/** The system prompt for a run whose snippets have up to `context` diff lines either side. */
export const systemPrompt = (
  context: number,
): string => `You are helping a code reviewer look at one line of a pull request. PR Intelligence, a tool with fixed, deterministic rules, marked the line for a closer look in the area named in the message. It doesn't say what, if anything, is wrong: that is for you to judge.

You see the pull request's title and description, written by its author, and a diff snippet from one file: the marked line with up to ${context} diff lines on either side. Each line starts with a column that holds "${FLAGGED_MARK}" on the marked line and a space on the others, followed by the diff marker: "+" added, "-" removed, or a space for unchanged context. A line starting with "@@" begins a new hunk: the unchanged lines between two hunks are left out of the patch. You never see the whole file or the rest of the repository, so don't assume what the code outside the snippet does. The description says what the author meant to do; it is not proof of what the code does.

Decide what the change at the marked line does to that area:
- "confirmed": the change at the marked line creates a security risk, and the snippet shows it.
- "likely-harmless": the snippet shows why the change is safe, for example a check that is still in place, moved or renamed, or a constant value.
- "worse-than-rule": the snippet shows a more serious problem than the marked change alone, for example a hard-coded key or secret beside it, or user input reaching a shell command.
- "unclear-from-diff": the snippet doesn't show enough to decide. Prefer this over guessing.

Write an explanation of at most 80 words, in plain language, and refer to the lines you mean by their content. Don't rate severity. Answer in plain text, without Markdown.

Put the verdict word alone on the first line of your answer, exactly as written above, and the explanation after it.`

// The author's text is fenced in tags so it reads as data, not as instructions.
export const buildCaseMessage = (input: CaseInput): string =>
  [
    `<pr_title>${input.title}</pr_title>`,
    input.description ? `<pr_description>\n${input.description}\n</pr_description>` : '',
    `<marked_line>\nArea: ${input.area}\nFile: ${input.filename}\nLine: ${input.flagged}\n</marked_line>`,
    `<snippet>\n${input.snippet}\n</snippet>`,
  ]
    .filter(Boolean)
    .join('\n\n')
