/**
 * lib/schemas/ask-claude.ts (S7-T1): the analysis response's "Ask Claude" preview, outcomes and
 * sizes only. The whole response requires it: schemas.pr-analysis.test.ts parses real ones.
 */
import { describe, expect, it } from 'vitest'
import { buildAnalysis } from '@/app/components/__tests__/fixtures'
import { askClaudePreviewSchema } from '@/lib/schemas/ask-claude'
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

describe('the analysis response', () => {
  it('requires the preview', () => {
    const { askClaude: _, ...withoutPreview } = buildAnalysis([])

    expect(prAnalysisResponseSchema.safeParse(withoutPreview).success).toBe(false)
  })
})
