// The link that opens Claude with the prompt (S7-T4; D33).

import { isLongPrompt } from './llm-view'

/** Claude on the web: a new chat, with the prompt filled in by `q` up to MAX_LINK_CHARS. */
export const CLAUDE_NEW_CHAT_URL = 'https://claude.ai/new'

/** The prompt link: the prompt in `q` up to MAX_LINK_CHARS, an empty message above it. */
export const buildPromptUrl = (prompt: string): string => {
  if (isLongPrompt(prompt.length)) return CLAUDE_NEW_CHAT_URL

  // encodeURIComponent, not URLSearchParams: a space must arrive as %20, never as "+".
  return `${CLAUDE_NEW_CHAT_URL}?q=${encodeURIComponent(prompt)}`
}
