/**
 * lib/schemas/agent-response.ts (E2, #182): one line of metrics/agent-responses.jsonl. Strict, so
 * the dashboard never reads a field it doesn't expect; names change only with a new schemaVersion.
 */
import { describe, expect, it } from 'vitest'
import { agentResponseSchema } from '../schemas/agent-response'

const VALID = {
  schemaVersion: 1,
  requestId: 'req_abc',
  agent: 'boba',
  model: 'claude-opus-5-5',
  effort: 'medium',
  branch: 'sprint-7-t9',
  subagent: false,
  startedAt: '2026-12-18T10:00:00.000Z',
  endedAt: '2026-12-18T10:00:02.500Z',
  tokens: {
    input: 10,
    output: 200,
    cacheRead: 3000,
    cacheWrite: 400,
    thinking: 0,
  },
}

const passes = (value: unknown): boolean => agentResponseSchema.safeParse(value).success

const withTokens = (overrides: Record<string, unknown>) => ({
  ...VALID,
  tokens: { ...VALID.tokens, ...overrides },
})

describe('agentResponseSchema', () => {
  it('accepts a full record, and null startedAt, model and effort', () => {
    expect(passes(VALID)).toBe(true)
    expect(passes({ ...VALID, startedAt: null, model: null, effort: null })).toBe(true)
  })

  it('returns exactly the listed fields', () => {
    expect(agentResponseSchema.parse(VALID)).toEqual(VALID)
  })

  it.each<[string, unknown]>([
    ['an extra top-level field', { ...VALID, prompt: 'secret' }],
    ['an extra field inside tokens', withTokens({ webSearch: 1 })],
    ['schemaVersion 2', { ...VALID, schemaVersion: 2 }],
    ['schemaVersion "1"', { ...VALID, schemaVersion: '1' }],
    ['a time in ms', { ...VALID, endedAt: 1766052000000 }],
    ['a non-ISO time', { ...VALID, startedAt: 'Dec 18, 2026' }],
    ['a null endedAt', { ...VALID, endedAt: null }],
    ['a negative token count', withTokens({ output: -1 })],
    ['a fractional token count', withTokens({ input: 1.5 })],
    ['an empty requestId', { ...VALID, requestId: '' }],
    ['an empty agent', { ...VALID, agent: '' }],
    ['an empty branch', { ...VALID, branch: '' }],
    ['a string subagent', { ...VALID, subagent: 'false' }],
  ])('rejects %s', (_, value) => {
    expect(passes(value)).toBe(false)
  })

  it.each(Object.keys(VALID))('requires %s', (key) => {
    const { [key as keyof typeof VALID]: _, ...rest } = VALID

    expect(passes(rest)).toBe(false)
  })

  it.each(Object.keys(VALID.tokens))('requires tokens.%s', (key) => {
    const { [key as keyof typeof VALID.tokens]: _, ...rest } = VALID.tokens

    expect(passes({ ...VALID, tokens: rest })).toBe(false)
  })
})
