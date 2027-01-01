/**
 * lib/schemas/ask-claude.ts (S7-T1, S7-T3): the analysis response's "Ask Claude" preview, outcomes
 * and sizes only (schemas.pr-analysis.test.ts parses real ones), and the prompt route's answer:
 * the prompt, or a 400 that says why there is none.
 */
import { describe, expect, it } from 'vitest'
import { buildAnalysis } from '@/app/components/__tests__/report-fixtures'
import {
  askClaudePreviewSchema,
  askClaudePromptSchema,
  askClaudeRefusalBodySchema,
} from '@/lib/schemas/ask-claude'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'
import { ASK_CLAUDE_OUTCOMES, ASK_CLAUDE_REASONS } from '@/lib/types/llm/ask-claude'

const FINDING = { id: 'R09:src/a.ts', outcome: 'sent', reason: 'Goes in the prompt for Claude.' }
const AVAILABLE = { available: true, findings: [FINDING], promptBytes: 6_000, promptChars: 5_990 }

describe('askClaudePreviewSchema', () => {
  it('accepts an available preview with its sizes', () => {
    expect(askClaudePreviewSchema.parse(AVAILABLE)).toEqual(AVAILABLE)
  })

  it.each(ASK_CLAUDE_REASONS)('accepts the reason %s', (reason) => {
    const preview = { available: false, reason, findings: [] }

    expect(askClaudePreviewSchema.parse(preview)).toEqual(preview)
  })

  it.each(ASK_CLAUDE_OUTCOMES)('accepts the outcome %s', (outcome) => {
    expect(
      askClaudePreviewSchema.safeParse({ ...AVAILABLE, findings: [{ ...FINDING, outcome }] })
        .success,
    ).toBe(true)
  })

  // The browser never gets prompt text: a field that isn't in the schema doesn't come through.
  it('drops a prompt or snippets the response might carry', () => {
    const parsed = askClaudePreviewSchema.parse({ ...AVAILABLE, prompt: 'code', snippets: [] })

    expect(parsed).toEqual(AVAILABLE)
  })

  it.each<[string, Record<string, unknown>]>([
    ['an unknown outcome', { findings: [{ ...FINDING, outcome: 'maybe' }] }],
    ['an unknown reason', { available: false, reason: 'too-big' }],
    ['a negative size', { promptBytes: -1 }],
    ['a fractional size', { promptChars: 1.5 }],
    ['no findings list', { findings: undefined }],
    ['no available flag', { available: undefined }],
  ])('rejects %s', (_, overrides) => {
    expect(askClaudePreviewSchema.safeParse({ ...AVAILABLE, ...overrides }).success).toBe(false)
  })
})

describe('askClaudePromptSchema', () => {
  const PROMPT = {
    prompt: 'You are helping…',
    promptBytes: 6_000,
    promptChars: 5_990,
    promptVersion: '7',
  }

  it('accepts the prompt with its sizes and version', () => {
    expect(askClaudePromptSchema.parse(PROMPT)).toEqual(PROMPT)
  })

  it.each<[string, Record<string, unknown>]>([
    ['an empty prompt', { prompt: '' }],
    ['no prompt', { prompt: undefined }],
    ['a negative size', { promptBytes: -1 }],
    ['a fractional size', { promptChars: 1.5 }],
    ['no version', { promptVersion: undefined }],
    ['a number for the version', { promptVersion: 7 }],
  ])('rejects %s', (_, overrides) => {
    expect(askClaudePromptSchema.safeParse({ ...PROMPT, ...overrides }).success).toBe(false)
  })
})

describe('askClaudeRefusalBodySchema', () => {
  it.each(ASK_CLAUDE_REASONS)('accepts a refusal for %s', (reason) => {
    const body = { error: 'No prompt for this PR.', reason }

    expect(askClaudeRefusalBodySchema.parse(body)).toEqual(body)
  })

  // Another 400, such as a bad URL or too many files, has no reason: it isn't a refusal.
  it.each<[string, Record<string, unknown>]>([
    ['an error without a reason', { error: 'Invalid PR URL' }],
    ['an unknown reason', { error: 'No prompt.', reason: 'too-big' }],
    ['a reason without a message', { reason: 'too-large' }],
  ])('rejects %s', (_, body) => {
    expect(askClaudeRefusalBodySchema.safeParse(body).success).toBe(false)
  })
})

describe('the analysis response', () => {
  it('requires the preview', () => {
    const { askClaude: _, ...withoutPreview } = buildAnalysis([])

    expect(prAnalysisResponseSchema.safeParse(withoutPreview).success).toBe(false)
  })
})
