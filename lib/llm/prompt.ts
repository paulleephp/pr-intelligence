// The instructions, in one place for the eval and "Ask Claude", from the templates in
// lib/llm/templates/. The message points at lines and
// names their area but doesn't say what PR Intelligence thinks is wrong (no rule, condition or
// severity), so each verdict is Claude's own reading of the change. The two differ only in how
// Claude answers: the eval asks for JSON to score, "Ask Claude" for plain text, since a person
// reads it.
import type { PrRequest } from '@/lib/types/llm/message'
import { IN_HUNK_REACH, MAX_EXPLANATION_WORDS } from './constants'
import { fillTemplate } from './template'
import answerJsonTemplate from './templates/findings-answer-json.txt?raw'
import answerPlainTextTemplate from './templates/findings-answer-plain-text.txt?raw'
import introTemplate from './templates/findings-intro.txt?raw'
import perAreaCapTemplate from './templates/findings-per-area-cap.txt?raw'
import verdictsTemplate from './templates/findings-verdicts.txt?raw'

/** How Claude is asked to answer: JSON for the eval's scoring, plain text for a person. */
export type AnswerFormat = 'json' | 'plain-text'

/** A prompt's kind: the findings prompt in one of its answer formats, or the general review. */
export type PromptKind = AnswerFormat | 'general-review'

/** Each prompt's version; it changes whenever its instructions change. */
export const PROMPT_VERSIONS: Readonly<Record<PromptKind, string>> = {
  json: '7',
  'plain-text': '8',
  'general-review': '2',
}

export interface PromptOptions {
  answerFormat: AnswerFormat
  /** The snippets' width: at least this many diff lines either side across changes. */
  context: number
  /** The eval's cap, which the instructions name; "Ask Claude" caps each rule, which they don't. */
  maxPerArea?: number
}

const ANSWER_TEMPLATES: Readonly<Record<AnswerFormat, string>> = {
  json: answerJsonTemplate,
  'plain-text': answerPlainTextTemplate,
}

// The eval names its cap on lines per area; "Ask Claude" caps each rule, which it doesn't name.
const perAreaCap = (maxPerArea: number | undefined): string =>
  maxPerArea === undefined ? '' : fillTemplate(perAreaCapTemplate, { maxPerArea })

/** The instructions for a message whose snippets have up to `context` diff lines either side. */
export const systemPrompt = ({ answerFormat, context, maxPerArea }: PromptOptions): string => {
  const intro = fillTemplate(introTemplate, {
    perAreaCap: perAreaCap(maxPerArea),
    inHunkReach: IN_HUNK_REACH,
    context,
  })
  const verdicts = fillTemplate(verdictsTemplate, {})
  const answer = fillTemplate(ANSWER_TEMPLATES[answerFormat], {
    maxExplanationWords: MAX_EXPLANATION_WORDS,
  })
  return [intro, verdicts, answer].join('\n\n')
}

/** The PR's findings as Claude reads them: the request as indented JSON. */
const buildPrMessage = (request: PrRequest): string => JSON.stringify(request, null, 2)

/** The one user message for a PR: the instructions, then the PR's findings as JSON. */
export const messageFor = (request: PrRequest, options: PromptOptions): string =>
  `${systemPrompt(options)}\n\n${buildPrMessage(request)}`
