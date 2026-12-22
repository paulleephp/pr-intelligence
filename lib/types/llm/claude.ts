import type { BetaMessage } from '@anthropic-ai/sdk/resources/beta/messages/messages'
import type { AssessmentPayload } from './payload'

export type AiVerdictKind = 'confirmed' | 'likely-harmless' | 'worse-than-rule' | 'unclear'

export interface AiVerdict {
  /** The finding's id, as in the payload. */
  id: string
  verdict: AiVerdictKind
  explanation: string
}

export interface AiAssessmentOutput {
  verdicts: AiVerdict[]
}

export type AssessErrorKind =
  | 'invalid-key'
  | 'rate-limited'
  | 'usage-limit'
  | 'refused'
  | 'invalid-output'
  | 'provider-error'
  | 'network'

export interface TokenUsage {
  inputTokens: number
  outputTokens: number
}

export interface AssessSuccess {
  ok: true
  verdicts: AiVerdict[]
  usage: TokenUsage
  /** The model that answered: a fallback model's id when the requested model declined. */
  model: string
  promptVersion: string
}

export interface AssessFailure {
  ok: false
  error: AssessErrorKind
}

export type AssessResult = AssessSuccess | AssessFailure

export interface AssessArgs {
  payload: AssessmentPayload
  /** The visitor's own key. Never stored, logged or sent anywhere but Anthropic. */
  apiKey: string
}

/** Reading one response: verdicts, or why they can't be used. */
export type OutputReading =
  | { ok: true; verdicts: AiVerdict[] }
  | { ok: false; error: 'refused' }
  | { ok: false; error: 'invalid-output'; issue: string }

export type SendFn = (content: string) => Promise<BetaMessage>
