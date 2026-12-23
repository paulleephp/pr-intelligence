// One request per case, with #205's settings (constants.ts). The client reads the key from the user's shell (ANTHROPIC_API_KEY, or an `ant auth login`
// profile); nothing here reads, prints or stores it.
import Anthropic from '@anthropic-ai/sdk'
import { EFFORT, FALLBACK_BETA, MAX_TOKENS, MODEL } from './constants'
import { buildCaseMessage, systemPrompt } from './prompt'
import { type CaseInput, type CaseOutput, VERDICTS, type Verdict } from './types'

// "unclear" is #205's word for the same verdict, so it's accepted too.
const ALIASES: Partial<Record<string, Verdict>> = { unclear: 'unclear-from-diff' }

// Quotes, bold, a full stop or a colon a model may put around the verdict word.
const WRAPPING = new Set(['"', "'", '*', '`', '.', ':'])

const unwrap = (word: string): string => {
  let start = 0
  let end = word.length
  while (start < end && WRAPPING.has(word[start])) start++
  while (end > start && WRAPPING.has(word[end - 1])) end--
  return word.slice(start, end)
}

/** The verdict word on the first line; anything else is invalid output. */
export const parseVerdict = (
  text: string,
): { verdict: Verdict | 'invalid'; explanation: string } => {
  const [first = '', ...rest] = text.trim().split('\n')
  const word = unwrap(first.trim().toLowerCase())
  const verdict = VERDICTS.find((v) => v === word) ?? ALIASES[word] ?? 'invalid'
  return { verdict, explanation: (verdict === 'invalid' ? text : rest.join('\n')).trim() }
}

export const createClient = (): Anthropic => new Anthropic()

/** The request for one case, also used to count its input tokens before the run. */
export const requestFor = (input: CaseInput, context: number) => ({
  model: MODEL,
  system: systemPrompt(context),
  messages: [{ role: 'user' as const, content: buildCaseMessage(input) }],
})

export const assess = async (
  client: Anthropic,
  input: CaseInput,
  context: number,
): Promise<CaseOutput> => {
  const response = await client.beta.messages.create({
    ...requestFor(input, context),
    max_tokens: MAX_TOKENS,
    output_config: { effort: EFFORT },
    betas: [FALLBACK_BETA],
    fallbacks: 'default',
  })
  const usage = {
    stopReason: response.stop_reason,
    servedBy: response.model,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  }
  if (response.stop_reason === 'refusal') {
    return { verdict: 'refusal', explanation: '', ...usage }
  }
  const text = response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('\n')
  return { ...parseVerdict(text), ...usage }
}
