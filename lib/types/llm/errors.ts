import type Anthropic from '@anthropic-ai/sdk'
import type { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { AssessErrorKind } from './claude'

/** The SDK's client class, loaded on demand; its static error classes are matched by type. */
export type AnthropicClass = typeof Anthropic

/** What may be logged about a failure: never the key, the payload or the message text. */
export interface AssessErrorLog {
  kind: AssessErrorKind
  status?: number
}

/** The parts of the SDK `assess` uses, loaded with a dynamic import. */
export interface LoadedSdk {
  Anthropic: AnthropicClass
  betaZodOutputFormat: typeof betaZodOutputFormat
}
