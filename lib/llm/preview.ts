import type { AskClaude, AskClaudePreview } from '@/lib/types/llm/ask-claude'

/** The analysis response's view of "Ask Claude": no prompt text, no code. */
export const toPreview = (askClaude: AskClaude): AskClaudePreview => {
  if ('prompt' in askClaude) {
    const { findings, promptBytes, promptChars, mode, notIncluded } = askClaude

    return {
      available: true,
      findings,
      promptBytes,
      promptChars,
      mode,
      ...(notIncluded && { notIncluded }),
    }
  }

  return { available: false, ...askClaude }
}
