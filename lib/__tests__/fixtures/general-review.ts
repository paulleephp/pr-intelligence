// Helpers for the general review's tests (S8-C18): reading the request back out of its prompt.
import type { AskClaude, NotIncludedFile } from '@/lib/types/llm/ask-claude'
import type { GeneralReviewRequest } from '@/lib/types/llm/message'
import { promptOf } from './ask-claude'

// The instructions hold no "{", so the request's JSON starts at the first one after a blank line.
const JSON_START = '\n\n{'

/** The JSON Claude reads after the general review's instructions. */
export const getGeneralRequest = (result: AskClaude): GeneralReviewRequest => {
  const prompt = promptOf(result)
  const start = prompt.indexOf(JSON_START)

  return JSON.parse(prompt.slice(start))
}

/** The files whose whole patches went in. */
export const getPatchedFiles = (result: AskClaude): string[] =>
  getGeneralRequest(result).patches.map(({ file }) => file)

/** The files left out, with why, as the result lists them. */
export const getNotIncluded = (result: AskClaude): NotIncludedFile[] =>
  'notIncluded' in result ? (result.notIncluded ?? []) : []
