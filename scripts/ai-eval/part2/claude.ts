// One `claude -p` call per PR (S7.2-T19), on the user's Claude plan through Claude Code, which is
// already signed in. Nothing here reads, sets or prints a key. The prompt goes in on stdin as one
// user message, the system text and then the PR's findings as JSON.
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { z } from 'zod'
import { messageFor as libMessageFor } from '@/lib/llm/prompt'
import type { PrRequest } from '@/lib/types/llm/message'
import type { PrBatch } from './batches'
import {
  CALL_TIMEOUT_MS,
  EFFORT,
  MAX_FINDINGS_PER_AREA,
  MODEL,
  NEUTRAL_SYSTEM_PROMPT,
} from './constants'
import type { Answer, CallUsage } from './types'
import { parseAnswers } from './verdict'

/** Claude Code's flags: no tools, MCP servers, skills, CLAUDE.md or saved session. */
export const CLAUDE_ARGS = [
  '-p',
  '--output-format',
  'json',
  '--model',
  MODEL,
  '--effort',
  EFFORT,
  '--system-prompt',
  NEUTRAL_SYSTEM_PROMPT,
  '--tools',
  '',
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--safe-mode',
  '--no-session-persistence',
]

/** The one user message for a PR: the system text, then the PR's findings as JSON. */
export const messageFor = (request: PrRequest, context: number): string =>
  libMessageFor(request, { answerFormat: 'json', context, maxPerArea: MAX_FINDINGS_PER_AREA })

// The parts of Claude Code's `--output-format json` result that the run records.
const modelUsageSchema = z.object({ outputTokens: z.number() })
const resultSchema = z.object({
  is_error: z.boolean(),
  subtype: z.string(),
  result: z.string().optional(),
  stop_reason: z.string().nullish(),
  total_cost_usd: z.number(),
  usage: z.object({
    input_tokens: z.number(),
    output_tokens: z.number(),
    cache_creation_input_tokens: z.number().optional(),
    cache_read_input_tokens: z.number().optional(),
  }),
  modelUsage: z.record(z.string(), modelUsageSchema).optional(),
})
type ClaudeResult = z.infer<typeof resultSchema>

// Runs in the system's temp folder, away from the repo, so no project settings or git status
// reach the call. The variables that would point Claude Code at another key, token or server
// are left out of the child's environment, unread, so it uses the Claude plan it is signed in to.
const runClaude = (message: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const {
      ANTHROPIC_API_KEY: _key,
      ANTHROPIC_AUTH_TOKEN: _token,
      ANTHROPIC_BASE_URL: _baseUrl,
      ...env
    } = process.env
    const child = spawn('claude', CLAUDE_ARGS, { cwd: tmpdir(), env, timeout: CALL_TIMEOUT_MS })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })
    child.on('error', reject)
    child.on('close', (code, signal) => {
      if (code === 0) resolve(stdout)
      else reject(new Error(`claude -p failed (${signal ?? `exit ${code}`}): ${stderr || stdout}`))
    })
    child.stdin.end(message)
  })

/** The model that wrote the answer: the one with the most output tokens. */
const servedByOf = ({ modelUsage }: ClaudeResult): string =>
  Object.entries(modelUsage ?? {}).sort(
    ([, a], [, b]) => b.outputTokens - a.outputTokens,
  )[0]?.[0] ?? MODEL

/** What one PR's call used, and each sent finding's answer by id. */
export interface Assessment {
  usage: CallUsage
  answers: Record<string, Answer>
}

export const assess = async (batch: PrBatch, context: number): Promise<Assessment> => {
  const started = performance.now()
  const result = resultSchema.parse(JSON.parse(await runClaude(messageFor(batch.request, context))))
  if (result.is_error) throw new Error(`claude -p: ${result.subtype}: ${result.result ?? ''}`)
  const usage: CallUsage = {
    call: batch.pr,
    ...(result.stop_reason && { stopReason: result.stop_reason }),
    servedBy: servedByOf(result),
    inputTokens: result.usage.input_tokens,
    cacheCreationInputTokens: result.usage.cache_creation_input_tokens ?? 0,
    cacheReadInputTokens: result.usage.cache_read_input_tokens ?? 0,
    outputTokens: result.usage.output_tokens,
    costUsd: result.total_cost_usd,
    durationMs: Math.round(performance.now() - started),
  }
  const ids = batch.sent.map((c) => c.id)
  const answers: Record<string, Answer> =
    result.stop_reason === 'refusal'
      ? Object.fromEntries(ids.map((id) => [id, { verdict: 'refusal' }]))
      : parseAnswers(result.result ?? '', ids)
  return { usage, answers }
}
