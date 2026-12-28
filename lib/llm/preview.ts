import type { AskClaude, AskClaudePreview } from '@/lib/types/llm/ask-claude'

/** The analysis response's view of "Ask Claude" (S7-T1): no prompt text, no code. */
export const toPreview = (askClaude: AskClaude): AskClaudePreview => {
  if ('prompt' in askClaude) {
    const { findings, promptBytes, promptChars } = askClaude
    return { available: true, findings, promptBytes, promptChars }
  }
  return { available: false, ...askClaude }
}
