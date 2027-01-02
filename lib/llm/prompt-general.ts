// The general-review prompt: for a PR with no finding that can be sent, Claude reads the included
// files' whole patches and says what deserves a closer look. As in the findings prompt, no rule,
// condition or severity of ours is named. The wording is in lib/llm/templates/.
import type { GeneralReviewRequest } from '@/lib/types/llm/message'
import { MAX_EXPLANATION_WORDS } from './constants'
import { fillTemplate } from './template'
import heldBackTemplate from './templates/general-flagged-held-back.txt?raw'
import nothingTemplate from './templates/general-flagged-nothing.txt?raw'
import generalReviewTemplate from './templates/general-review.txt?raw'

/**
 * The one user message for a general review: the instructions, then the PR as JSON.
 * `heldBack`: the PR had findings, but none could be sent.
 */
export const generalReviewMessage = (request: GeneralReviewRequest, heldBack: boolean): string => {
  const flaggedTemplate = heldBack ? heldBackTemplate : nothingTemplate
  const instructions = fillTemplate(generalReviewTemplate, {
    flagged: fillTemplate(flaggedTemplate, {}),
    maxExplanationWords: MAX_EXPLANATION_WORDS,
  })

  return `${instructions}\n\n${JSON.stringify(request, null, 2)}`
}
