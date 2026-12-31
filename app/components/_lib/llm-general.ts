// The general review's text (S8-C18; wording approved by the user, 2026-12-30): what Claude gets
// when no finding can be sent, and which files were left out of the prompt, and why.

import {
  NOT_INCLUDED_REASONS,
  type NotIncludedFile,
  type NotIncludedReason,
} from '@/lib/types/llm/ask-claude'
import type { NotIncludedGroup } from '@/types/ui/llm'
import { pluralize } from './format'

/** What a general-review prompt carries, in place of "N findings". */
export const GENERAL_CONTENTS = `the PR's JavaScript and TypeScript changes, without tests`

/** The line that replaces the "Will be sent" list. */
export const generalReviewLine = (heldBack: boolean): string => {
  const flagged = heldBack
    ? 'Lines were flagged, but none could be sent here'
    : 'No lines were flagged'

  return `${flagged}, so Claude gets ${GENERAL_CONTENTS}, for a general review.`
}

/** What the prompt carries: its findings, or the PR's changes for a general review. */
export const promptContents = (sentCount: number, general: boolean): string =>
  general ? GENERAL_CONTENTS : pluralize(sentCount, 'finding')

// Why the files were left out, after "N files"; each verb comes singular and plural.
const LEFT_OUT: Record<NotIncludedReason, { one: string; many: string }> = {
  'too large to fit': {
    one: `didn't fit in the prompt and isn't included`,
    many: `didn't fit in the prompt and aren't included`,
  },
  'may hold a secret': {
    one: `may hold a secret and isn't included`,
    many: `may hold a secret and aren't included`,
  },
  'no patch from GitHub': {
    one: `has no diff from GitHub and isn't included`,
    many: `have no diff from GitHub and aren't included`,
  },
}

const leftOutLine = (reason: NotIncludedReason, count: number): string => {
  const why = count === 1 ? LEFT_OUT[reason].one : LEFT_OUT[reason].many

  return `${pluralize(count, 'file')} ${why}`
}

/** The files left out, one group per reason, in the reasons' order; files keep the PR's order. */
export const groupNotIncluded = (notIncluded: NotIncludedFile[]): NotIncludedGroup[] => {
  const groups = NOT_INCLUDED_REASONS.map((reason) => {
    const files = notIncluded.filter((entry) => entry.reason === reason).map(({ file }) => file)
    return { reason, line: leftOutLine(reason, files.length), files }
  })

  return groups.filter((group) => group.files.length > 0)
}
