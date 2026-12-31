import { z } from 'zod'
import {
  ASK_CLAUDE_MODES,
  ASK_CLAUDE_OUTCOMES,
  ASK_CLAUDE_REASONS,
  type AskClaudePreview,
  type AskClaudePromptResponse,
  type AskClaudeRefusalBody,
  type FindingEligibility,
  NOT_INCLUDED_REASONS,
  type NotIncludedFile,
} from '@/lib/types/llm/ask-claude'
import { countSchema } from './common'

const findingEligibilitySchema = z.object({
  id: z.string(),
  outcome: z.enum(ASK_CLAUDE_OUTCOMES),
  reason: z.string(),
}) satisfies z.ZodType<FindingEligibility>

const notIncludedFileSchema = z.object({
  file: z.string(),
  reason: z.enum(NOT_INCLUDED_REASONS),
}) satisfies z.ZodType<NotIncludedFile>

/**
 * The analysis response's "Ask Claude" preview (S7-T1): outcomes and sizes, never code. The mode
 * and a general review's left-out files are there when a prompt was built (S8-C18).
 */
export const askClaudePreviewSchema = z.object({
  available: z.boolean(),
  reason: z.enum(ASK_CLAUDE_REASONS).optional(),
  findings: z.array(findingEligibilitySchema),
  promptBytes: countSchema.optional(),
  promptChars: countSchema.optional(),
  mode: z.enum(ASK_CLAUDE_MODES).optional(),
  notIncluded: z.array(notIncludedFileSchema).optional(),
}) satisfies z.ZodType<AskClaudePreview>

/** GET /api/pr/ask-claude's answer (S7-T3): the prompt, its size and its version. */
export const askClaudePromptSchema = z.object({
  prompt: z.string().min(1),
  promptBytes: countSchema,
  promptChars: countSchema,
  promptVersion: z.string(),
}) satisfies z.ZodType<AskClaudePromptResponse>

/** The route's 400 body when it builds no prompt: the message and why. */
export const askClaudeRefusalBodySchema = z.object({
  error: z.string(),
  reason: z.enum(ASK_CLAUDE_REASONS),
}) satisfies z.ZodType<AskClaudeRefusalBody>
