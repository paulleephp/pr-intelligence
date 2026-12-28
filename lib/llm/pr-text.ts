// The PR's own text for "Ask Claude" (S7-T1): the title and the cut description, each left out
// when it may hold a secret, never redacted.
import type { PullText } from '@/lib/types/llm/ask-claude'
import type { PrText } from '@/lib/types/llm/message'
import { MAX_DESCRIPTION_CHARS } from './constants'
import { textMayHoldSecret } from './secret-scan'

// The detectors take a file name; the PR's own text has none.
const PR_TEXT_NAME = 'pull-request.txt'

export const toPrText = ({ title, body }: PullText): PrText => {
  const text: PrText = {}
  if (!textMayHoldSecret(title, PR_TEXT_NAME)) text.title = title
  const trimmed = body?.trim()
  const description = trimmed?.slice(0, MAX_DESCRIPTION_CHARS)
  if (description && !textMayHoldSecret(description, PR_TEXT_NAME)) text.description = description
  return text
}
