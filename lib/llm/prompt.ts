// The instructions, in one place for the eval and "Ask Claude" (S7-T1). The message points at
// lines and names their area but doesn't say what PR Intelligence thinks is wrong (no rule,
// condition or severity), so each verdict is Claude's own reading of the change. The two differ
// only in how Claude answers: the eval asks for JSON to score (prompt 6, S7.2-T19), "Ask Claude"
// for plain text, since a person reads it (prompt 7; the user, 2026-12-28).
import type { PrRequest } from '@/lib/types/llm/message'
import { IN_HUNK_REACH, MAX_EXPLANATION_WORDS } from './constants'

/** How Claude is asked to answer: JSON for the eval's scoring, plain text for a person. */
export type AnswerFormat = 'json' | 'plain-text'

/** A prompt's kind: the findings prompt in one of its answer formats, or the general review. */
export type PromptKind = AnswerFormat | 'general-review'

/** Each prompt's version; it changes whenever its instructions change. */
export const PROMPT_VERSIONS: Readonly<Record<PromptKind, string>> = {
  json: '6',
  'plain-text': '7',
  'general-review': '1',
}

export interface PromptOptions {
  answerFormat: AnswerFormat
  /** The snippets' width: at least this many diff lines either side across changes. */
  context: number
  /** The eval's cap, which the instructions name; "Ask Claude" caps each rule, which they don't. */
  maxPerArea?: number
}

// What to judge and the four verdicts.
const VERDICT_INSTRUCTIONS = `For each finding, decide whether the code at its marked line is safe for its area after the change:
- "confirmed": the change at the marked line creates a security risk, and the snippets show it.
- "likely-harmless": the snippets show why the code is safe after the change, for example a check that is still in place, moved or renamed, or a constant value. A change that adds no new risk isn't enough on its own: the result has to be shown to be safe.
- "worse-than-rule": the snippets show a more serious problem than the marked change alone, for example a hard-coded key or secret beside it, or user input reaching a shell command.
- "unclear-from-diff": the snippets don't show enough to decide whether the result is safe, even when the change itself adds no new risk. Prefer this over guessing.`

// How to answer, by format.
const ANSWER_FORMATS: Readonly<Record<AnswerFormat, string>> = {
  json: `Answer with JSON only, no Markdown and no other text, in this shape, with one entry for every finding id:
{"findings": [{"id": "<id>", "verdict": "<one of the four words above>", "explanation": "<at most ${MAX_EXPLANATION_WORDS} words, in plain language, referring to lines by their content>"}]}
Don't rate severity.`,
  'plain-text': `Answer in plain text, one short section per finding, in order of id. Start each with the finding's id, file and line, then its verdict in plain words (confirmed, likely harmless, worse than the rule, or unclear from the diff), then why, in at most ${MAX_EXPLANATION_WORDS} words of plain language, referring to lines by their content.
Don't rate severity.`,
}

/** The instructions for a message whose snippets have up to `context` diff lines either side. */
export const systemPrompt = ({
  answerFormat,
  context,
  maxPerArea,
}: PromptOptions): string => `You are helping a code reviewer look at lines of a pull request. PR Intelligence, a tool with fixed, deterministic rules, marked each line for a closer look in the area its group names. It doesn't say what, if anything, is wrong: that is for you to judge, line by line. Every marked line deserves the same care, however many there are.

The pull request comes as JSON after these instructions. "pr" holds its title and description, written by its author. "areas" groups the marked lines by area${maxPerArea === undefined ? '' : `, at most ${maxPerArea} per area`}; "omittedFindings", when present, says how many more lines of that area were marked but left out. Each finding has an "id", its "file" and its "line" ("removed" counts lines in the old file, "added" in the new one). "snippets" holds the diff around the marked lines, one or more per file: up to ${IN_HUNK_REACH} diff lines either side within a marked line's own change and the changes just before and after it, and at least ${context} across changes. When "wholePatch" is true, "snippets" instead holds the whole patch of each of the pull request's JavaScript and TypeScript files; files without a marked line have no gutter, and a listed file with no patch is one GitHub leaves out, such as a very large one. Each snippet line starts with a gutter that shows a finding's id in brackets, like "[31]", on its marked line and spaces on the others, followed by the diff marker: "+" added, "-" removed, or a space for unchanged context. A line starting with "@@" begins a new hunk: the unchanged lines between two hunks are left out of the patch. "changedFiles", when present, lists the pull request's JavaScript and TypeScript files with their added and removed line counts. "otherFiles", when present, shows lines added in files without a marked line that look like access checks, as context only: a check removed in one file may have moved there. You may use what one snippet shows when judging another, but you never see the whole files or the rest of the repository, so don't assume what code outside the snippets does. The description says what the author meant to do; it is not proof of what the code does.

${VERDICT_INSTRUCTIONS}

${ANSWER_FORMATS[answerFormat]}`

/** The PR's findings as Claude reads them: the request as indented JSON. */
const buildPrMessage = (request: PrRequest): string => JSON.stringify(request, null, 2)

/** The one user message for a PR: the instructions, then the PR's findings as JSON. */
export const messageFor = (request: PrRequest, options: PromptOptions): string =>
  `${systemPrompt(options)}\n\n${buildPrMessage(request)}`
