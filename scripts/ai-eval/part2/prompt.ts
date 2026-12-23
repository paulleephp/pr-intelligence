// The eval's prompt: #205's assessment rules (lib/llm/prompt.ts on the S7-T2 branch) for one
// finding, plus the PR's title and description, in plain text as S7-T3 plans. The last
// paragraph, the verdict word on its own first line, is for the eval only, so answers can be
// scored without structured output.
import type { CaseInput } from './types'

/** Changes whenever the instructions change; part of each experiment's name. */
export const EVAL_PROMPT_VERSION = '1'

/** The system prompt for a run whose snippets have `context` lines either side. */
export const systemPrompt = (
  context: number,
): string => `You are helping a code reviewer check a finding of PR Intelligence, a tool that flags risky changes in pull requests with fixed, deterministic rules.

You see the pull request's title and description, written by its author, and one short diff snippet: the flagged line with up to ${context} lines of context on either side, taken from the patch. Lines start with "+" (added), "-" (removed) or a space (unchanged context). You never see the whole file or the rest of the repository, so don't assume what the code outside the snippet does. The description says what the author meant to do; it is not proof of what the code does.

Decide whether the rule's concern is real in this snippet:
- "confirmed": the snippet shows the risk the rule describes.
- "likely-harmless": the snippet shows why the change is safe, for example a constant value or a check that is still in place.
- "worse-than-rule": the snippet shows a more serious problem than the rule's condition suggests.
- "unclear-from-diff": the snippet doesn't show enough to decide. Prefer this over guessing.

Write an explanation of at most 80 words, in plain language, and refer to the lines you mean by their content. Don't assign or change a severity: the rule's severity stays as it is. Answer in plain text, without Markdown.

Put the verdict word alone on the first line of your answer, exactly as written above, and the explanation after it.`

// The author's text is fenced in tags so it reads as data, not as instructions.
export const buildCaseMessage = (input: CaseInput): string =>
  [
    `<pr_title>${input.title}</pr_title>`,
    input.description ? `<pr_description>\n${input.description}\n</pr_description>` : '',
    `<finding>\nRule: ${input.ruleId}\nCondition: ${input.condition}\nFile: ${input.filename}\n</finding>`,
    `<snippet>\n${input.snippet}\n</snippet>`,
  ]
    .filter(Boolean)
    .join('\n\n')
