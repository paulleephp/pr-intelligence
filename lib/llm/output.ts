import type { BetaMessage, BetaUsage } from '@anthropic-ai/sdk/resources/beta/messages/messages'
import { aiAssessmentAnswerSchema } from '@/lib/schemas/ai-assessment'
import type { AiVerdict, OutputReading, TokenUsage } from '@/lib/types/llm/claude'
import type { AssessmentPayload } from '@/lib/types/llm/payload'
import { STOP_REASON_END_TURN, STOP_REASON_REFUSAL, TEXT_BLOCK } from './constants'

const invalid = (issue: string): OutputReading => ({ ok: false, error: 'invalid-output', issue })

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

// Every finding gets exactly one verdict, and no verdict names a finding we didn't send.
const findIdIssue = (verdicts: AiVerdict[], payload: AssessmentPayload): string | null => {
  const sent = payload.findings.map((finding) => finding.id)
  const answered = verdicts.map((verdict) => verdict.id)
  const missing = sent.filter((id) => !answered.includes(id))
  const unknown = answered.filter((id) => !sent.includes(id))
  const repeated = answered.length !== new Set(answered).size
  if (missing.length) return `no verdict for ${missing.join(', ')}`
  if (unknown.length) return `verdicts for ids that weren't sent: ${unknown.join(', ')}`
  return repeated ? 'more than one verdict for a finding' : null
}

/** Reads one response. `stop_reason` comes first: a refusal or a cut-off answer isn't parsed. */
export const readOutput = (message: BetaMessage, payload: AssessmentPayload): OutputReading => {
  if (message.stop_reason === STOP_REASON_REFUSAL) return { ok: false, error: 'refused' }
  if (message.stop_reason !== STOP_REASON_END_TURN) return invalid('the answer was cut off')
  const text = message.content.find((block) => block.type === TEXT_BLOCK)
  if (text?.type !== TEXT_BLOCK) return invalid('there was no JSON answer')
  const parsed = aiAssessmentAnswerSchema.safeParse(parseJson(text.text))
  if (!parsed.success) return invalid('it didn’t match the required JSON schema')
  const idIssue = findIdIssue(parsed.data.verdicts, payload)
  return idIssue ? invalid(idIssue) : { ok: true, verdicts: parsed.data.verdicts }
}

/** Tokens billed for the request, including a declined attempt before a fallback model ran. */
export const readUsage = (usage: BetaUsage): TokenUsage => {
  const iterations = usage.iterations ?? []
  if (iterations.length === 0) {
    return { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens }
  }
  const inputTokens = iterations.reduce((sum, entry) => sum + entry.input_tokens, 0)
  const outputTokens = iterations.reduce((sum, entry) => sum + entry.output_tokens, 0)
  return { inputTokens, outputTokens }
}

export const addUsage = (a: TokenUsage, b: TokenUsage): TokenUsage => ({
  inputTokens: a.inputTokens + b.inputTokens,
  outputTokens: a.outputTokens + b.outputTokens,
})
