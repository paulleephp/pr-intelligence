import { z } from 'zod'
import type { Pattern } from '@/lib/types/diff/pattern'
import { AUTH_CHECK_CHANGES, PATTERN_SEVERITIES } from './constants'

export const countSchema = z.int().nonnegative()

export const severitySchema = z.enum(PATTERN_SEVERITIES)

export const patternSchema = z.object({
  ruleId: z.string(),
  severity: severitySchema,
  filename: z.string(),
  message: z.string(),
  evidence: z.string().optional(),
  change: z.enum(AUTH_CHECK_CHANGES).optional(),
  line: z.int().positive().optional(),
  oldLine: z.int().positive().optional(),
  id: z.string().optional(),
}) satisfies z.ZodType<Pattern>

export const errorBodySchema = z.object({ error: z.string() })
