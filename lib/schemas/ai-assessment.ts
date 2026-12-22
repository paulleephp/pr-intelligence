import { z } from 'zod'
import { AI_VERDICT_KINDS } from '@/lib/llm/constants'
import type { AiAssessmentOutput, AiVerdict } from '@/lib/types/llm/claude'

// Sent to Claude as the structured output format (S7-T2), then checked again on the answer.
// Length limits are in the prompt: structured outputs don't enforce string lengths.
export const aiVerdictSchema = z.object({
  id: z.string(),
  verdict: z.enum(AI_VERDICT_KINDS),
  explanation: z.string(),
}) satisfies z.ZodType<AiVerdict>

export const aiAssessmentOutputSchema = z.object({
  verdicts: z.array(aiVerdictSchema),
}) satisfies z.ZodType<AiAssessmentOutput>

// Checks the answer. Claude 5.5 can return an enum value in other capitals with no error
// (structured outputs docs), so the verdict is lowercased before it's checked.
const answerVerdictSchema = aiVerdictSchema.extend({
  verdict: z.string().toLowerCase().pipe(z.enum(AI_VERDICT_KINDS)),
}) satisfies z.ZodType<AiVerdict>

export const aiAssessmentAnswerSchema = z.object({
  verdicts: z.array(answerVerdictSchema),
}) satisfies z.ZodType<AiAssessmentOutput>
