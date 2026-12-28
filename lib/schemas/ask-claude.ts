import { z } from 'zod'
import {
  ASK_CLAUDE_OUTCOMES,
  ASK_CLAUDE_REASONS,
  type AskClaudePreview,
  type FindingEligibility,
} from '@/lib/types/llm/ask-claude'
import { countSchema } from './common'

const findingEligibilitySchema = z.object({
  id: z.string(),
  outcome: z.enum(ASK_CLAUDE_OUTCOMES),
  reason: z.string(),
}) satisfies z.ZodType<FindingEligibility>

/** The analysis response's "Ask Claude" preview (S7-T1): outcomes and sizes, never code. */
export const askClaudePreviewSchema = z.object({
  available: z.boolean(),
  reason: z.enum(ASK_CLAUDE_REASONS).optional(),
  findings: z.array(findingEligibilitySchema),
  promptBytes: countSchema.optional(),
  promptChars: countSchema.optional(),
}) satisfies z.ZodType<AskClaudePreview>
