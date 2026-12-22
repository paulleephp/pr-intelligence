// The Claude call for AI assessment (S7-T2). It runs in the visitor's browser with the visitor's
// own key: the key reaches Anthropic and nothing else (SPRINT7.md "The user's own Anthropic key").
// The SDK is imported inside `assess`, so it loads only on "Assess", in its own chunk, and this
// module reads no browser global when it's imported (prerender). Nothing here logs the key or
// the payload.
import { aiAssessmentOutputSchema } from '@/lib/schemas/ai-assessment'
import type { AssessArgs, AssessResult, SendFn, TokenUsage } from '@/lib/types/llm/claude'
import type { AssessErrorLog, LoadedSdk } from '@/lib/types/llm/errors'
import type { AssessmentPayload } from '@/lib/types/llm/payload'
import {
  CLAUDE_EFFORT,
  CLAUDE_FALLBACKS,
  CLAUDE_MAX_TOKENS,
  CLAUDE_MODEL,
  INVALID_OUTPUT_ATTEMPTS,
  SERVER_SIDE_FALLBACK_BETA,
} from './constants'
import { toErrorLog } from './errors'
import { addUsage, readOutput, readUsage } from './output'
import {
  ASSESSMENT_INSTRUCTIONS,
  buildAssessmentMessage,
  buildRetryMessage,
  PROMPT_VERSION,
} from './prompt'

const NO_USAGE: TokenUsage = { inputTokens: 0, outputTokens: 0 }

const loadSdk = async (): Promise<LoadedSdk> => {
  const [sdk, zodHelpers] = await Promise.all([
    import('@anthropic-ai/sdk'),
    import('@anthropic-ai/sdk/helpers/beta/zod'),
  ])
  return { Anthropic: sdk.default, betaZodOutputFormat: zodHelpers.betaZodOutputFormat }
}

const SDK_LOAD_FAILURE: AssessErrorLog = { kind: 'network' }

// The SDK chunk didn't load (offline, or a deploy replaced it). Logged like every failure here:
// the kind only, never the error itself.
const loadSdkSafe = async (): Promise<LoadedSdk | null> => {
  try {
    return await loadSdk()
  } catch {
    console.error('Claude client failed to load:', SDK_LOAD_FAILURE)
    return null
  }
}

// One client per call, with the visitor's key only: passing `apiKey` stops the SDK from reading
// any other credential (environment, profile). It sends the key as `Authorization: Bearer`.
const createSender = ({ Anthropic, betaZodOutputFormat }: LoadedSdk, apiKey: string): SendFn => {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, logLevel: 'off' })
  const format = betaZodOutputFormat(aiAssessmentOutputSchema)
  return (content) =>
    client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: CLAUDE_MAX_TOKENS,
      system: ASSESSMENT_INSTRUCTIONS,
      messages: [{ role: 'user', content }],
      output_config: { effort: CLAUDE_EFFORT, format },
      fallbacks: CLAUDE_FALLBACKS,
      betas: [SERVER_SIDE_FALLBACK_BETA],
    })
}

// Invalid output is retried once with the validation issue; a refusal is final.
const runAttempts = async (send: SendFn, payload: AssessmentPayload): Promise<AssessResult> => {
  let usage = NO_USAGE
  let issue: string | null = null
  for (let attempt = 0; attempt < INVALID_OUTPUT_ATTEMPTS; attempt++) {
    const content = issue ? buildRetryMessage(payload, issue) : buildAssessmentMessage(payload)
    const message = await send(content)
    usage = addUsage(usage, readUsage(message.usage))
    const reading = readOutput(message, payload)
    if (reading.ok) {
      const { verdicts } = reading
      return { ok: true, verdicts, usage, model: message.model, promptVersion: PROMPT_VERSION }
    }
    if (reading.error === 'refused') return { ok: false, error: 'refused' }
    issue = reading.issue
  }
  return { ok: false, error: 'invalid-output' }
}

/** Asks Claude for a verdict on each finding in the payload. Never throws. */
export const assess = async ({ payload, apiKey }: AssessArgs): Promise<AssessResult> => {
  if (!apiKey.trim()) return { ok: false, error: 'invalid-key' }
  const sdk = await loadSdkSafe()
  if (!sdk) return { ok: false, error: SDK_LOAD_FAILURE.kind }
  try {
    return await runAttempts(createSender(sdk, apiKey), payload)
  } catch (error) {
    const log = toErrorLog(error, sdk.Anthropic)
    console.error('Claude assessment failed:', log)
    return { ok: false, error: log.kind }
  }
}
