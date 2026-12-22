/**
 * Reading one Claude response (lib/llm/output.ts, S7-T2): stop_reason first, then the JSON
 * answer, the verdict schema (lib/schemas/ai-assessment.ts) and one verdict per finding id.
 * Token usage, with and without a fallback model's iterations.
 */
import type { BetaMessage } from '@anthropic-ai/sdk/resources/beta/messages/messages'
import { describe, expect, it } from 'vitest'
import { addUsage, readOutput, readUsage } from '@/lib/llm/output'
import { aiAssessmentAnswerSchema } from '@/lib/schemas/ai-assessment'
import { answer, IDS, message, PAYLOAD, verdictsFor } from './fixtures/llm'

const read = (overrides: Parameters<typeof message>[0] = {}) =>
  readOutput(message(overrides) as unknown as BetaMessage, PAYLOAD)

const [FIRST = '', SECOND = ''] = IDS

describe('readOutput', () => {
  it('reads a valid answer as verdicts', () => {
    expect(read()).toEqual({ ok: true, verdicts: verdictsFor() })
  })

  it('reports a refusal as refused, without reading the content', () => {
    expect(read({ stop_reason: 'refusal', text: answer() })).toEqual({
      ok: false,
      error: 'refused',
    })
  })

  it.each(['max_tokens', 'pause_turn', 'tool_use', 'stop_sequence'])(
    'treats stop_reason %s as a cut-off answer, even with valid JSON',
    (stop_reason) => {
      expect(read({ stop_reason })).toEqual({
        ok: false,
        error: 'invalid-output',
        issue: 'the answer was cut off',
      })
    },
  )

  it.each([
    ['no text block', { text: null }, 'there was no JSON answer'],
    ['text that is not JSON', { text: 'Here are the verdicts:' }, 'schema'],
    ['JSON without verdicts', { text: '{"results": []}' }, 'schema'],
    ['an unknown verdict', { text: answer(verdictsFor(IDS, 'safe')) }, 'schema'],
    [
      'a verdict without an explanation',
      { text: answer(IDS.map((id) => ({ id, verdict: 'unclear' }))) },
      'schema',
    ],
    ['a missing finding', { text: answer(verdictsFor([FIRST])) }, `no verdict for ${SECOND}`],
    [
      'an id that was not sent',
      { text: answer(verdictsFor([...IDS, 'R007:x.ts:1'])) },
      "verdicts for ids that weren't sent: R007:x.ts:1",
    ],
    [
      'two verdicts for one finding',
      { text: answer(verdictsFor([FIRST, SECOND, FIRST])) },
      'more than one verdict for a finding',
    ],
  ])('reports %s as invalid output', (_, overrides, issue) => {
    const reading = read(overrides)

    expect(reading).toMatchObject({ ok: false, error: 'invalid-output' })
    expect(!reading.ok && reading.error === 'invalid-output' && reading.issue).toContain(issue)
  })

  it('accepts the verdicts in any order', () => {
    expect(read({ text: answer(verdictsFor([SECOND, FIRST])) })).toMatchObject({ ok: true })
  })
})

describe('aiAssessmentAnswerSchema', () => {
  it.each(['CONFIRMED', 'Worse-Than-Rule', 'unclear'])('accepts and lowercases %s', (verdict) => {
    const parsed = aiAssessmentAnswerSchema.parse({ verdicts: verdictsFor([FIRST], verdict) })

    expect(parsed.verdicts[0]?.verdict).toBe(verdict.toLowerCase())
  })

  it.each(['likely harmless', 'harmless', ''])('rejects the verdict %j', (verdict) => {
    expect(
      aiAssessmentAnswerSchema.safeParse({ verdicts: verdictsFor([FIRST], verdict) }).success,
    ).toBe(false)
  })
})

describe('readUsage and addUsage', () => {
  it('uses the top-level usage when there are no iterations', () => {
    expect(readUsage({ input_tokens: 10, output_tokens: 2 } as never)).toEqual({
      inputTokens: 10,
      outputTokens: 2,
    })
  })

  it('uses the top-level usage when iterations is empty', () => {
    expect(readUsage({ input_tokens: 10, output_tokens: 2, iterations: [] } as never)).toEqual({
      inputTokens: 10,
      outputTokens: 2,
    })
  })

  it('sums the iterations when a fallback model ran, so the declined attempt is counted', () => {
    const usage = {
      input_tokens: 900,
      output_tokens: 250,
      iterations: [
        { type: 'message', input_tokens: 1000, output_tokens: 10 },
        { type: 'fallback_message', input_tokens: 900, output_tokens: 250 },
      ],
    }

    expect(readUsage(usage as never)).toEqual({ inputTokens: 1900, outputTokens: 260 })
  })

  it('adds two usages field by field', () => {
    expect(
      addUsage({ inputTokens: 1, outputTokens: 2 }, { inputTokens: 30, outputTokens: 40 }),
    ).toEqual({ inputTokens: 31, outputTokens: 42 })
  })
})
