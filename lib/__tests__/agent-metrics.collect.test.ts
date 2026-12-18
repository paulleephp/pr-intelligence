/**
 * lib/agent-metrics/collect.ts (E2, #182): agentNameOf, collectResponses and dedupeResponses, on
 * in-memory records only.
 */
import { describe, expect, it } from 'vitest'
import { agentNameOf, collectResponses, dedupeResponses } from '../agent-metrics/collect'
import type { TranscriptRecord } from '../types/agent-metrics/metrics'
import { assistantLine, record, response, T0, tokens } from './agent-metrics-fixtures'

const collect = (records: TranscriptRecord[], agent?: string, sidechain = false) =>
  collectResponses({ records, agent, sidechain })

const named = (agentName: string): TranscriptRecord => record('agent-name', null, { agentName })

describe('agentNameOf', () => {
  it('gives the last agent-name, since a session can be renamed', () => {
    expect(agentNameOf([named('mochi'), record('user', 1), named('kimchi')])).toBe('kimchi')
  })

  it('ignores agent-name records with no name, and other types with a name', () => {
    expect(
      agentNameOf([
        named('boba'),
        record('agent-name', null),
        record('user', 1, { agentName: 'takoyaki' }),
      ]),
    ).toBe('boba')
  })

  it('is undefined with no agent-name record', () => {
    expect(agentNameOf([record('user', 0)])).toBeUndefined()
  })
})

describe('collectResponses', () => {
  it('merges lines with the same requestId, using the last tokens and end time', () => {
    const [merged, ...rest] = collect([
      named('boba'),
      record('user', 0),
      assistantLine('req-1', 2, { output: 10 }),
      assistantLine('req-1', 5, { output: 300, thinking: 40 }),
    ])

    expect(rest).toEqual([])
    expect(merged).toEqual({
      requestId: 'req-1',
      agent: 'boba',
      branch: 'sprint-7-t9',
      model: 'claude-opus-5-5',
      requestedAt: T0,
      start: T0 + 2000,
      end: T0 + 5000,
      latencyMs: 5000,
      tokens: tokens({ output: 300, thinking: 40 }),
      sidechain: false,
    })
  })

  it('measures latency from the record before the first line: a user, assistant or system one', () => {
    const responses = collect([
      record('user', 0),
      assistantLine('req-1', 3),
      record('system', 10),
      record('progress', 11),
      assistantLine('req-2', 12),
      assistantLine('req-3', 20),
    ])

    expect(responses.map((r) => [r.requestId, r.latencyMs])).toEqual([
      ['req-1', 3000],
      ['req-2', 2000],
      ['req-3', 8000],
    ])
  })

  it('gives a null latency when nothing comes before the response', () => {
    const [first] = collect([assistantLine('req-1', 4)])

    expect(first).toMatchObject({ requestedAt: null, latencyMs: null })
  })

  it('ignores records of other types and records with no timestamp', () => {
    const responses = collect([
      record('user', null),
      record('summary', 1),
      assistantLine('req-1', 3),
      { ...assistantLine('req-2', 4), timestamp: null },
      { ...assistantLine('req-3', 5), type: 'progress' },
    ])

    expect(responses.map((r) => [r.requestId, r.latencyMs])).toEqual([['req-1', null]])
  })

  it('treats an assistant line with no requestId or no usage as the turn before a response', () => {
    const responses = collect([
      { ...assistantLine('ignored', 1), requestId: undefined },
      assistantLine('req-1', 4),
      { ...assistantLine('no-usage', 6), tokens: undefined },
      assistantLine('req-2', 7),
    ])

    expect(responses.map((r) => [r.requestId, r.latencyMs])).toEqual([
      ['req-1', 3000],
      ['req-2', 1000],
    ])
  })

  it.each<[string, string | undefined, string]>([
    ['a task branch', 'sprint-7-t9', 'sprint-7-t9'],
    ['HEAD', 'HEAD', '(detached)'],
    ['no branch', undefined, '(none)'],
  ])('labels %s as %s', (_, gitBranch, branch) => {
    const [first] = collect([assistantLine('req-1', 1, {}, { gitBranch })])

    expect(first.branch).toBe(branch)
  })

  it("uses '' for a missing model", () => {
    const [first] = collect([assistantLine('req-1', 1, {}, { model: undefined })])

    expect(first.model).toBe('')
  })

  it('uses the agent override and passes sidechain through', () => {
    const [first] = collect([named('kimchi'), assistantLine('req-1', 1)], 'boba', true)

    expect(first).toMatchObject({ agent: 'boba', sidechain: true })
  })

  it('names an unnamed session (unnamed)', () => {
    const [first] = collect([assistantLine('req-1', 1)])

    expect(first.agent).toBe('(unnamed)')
  })

  it('returns nothing for no records', () => {
    expect(collect([])).toEqual([])
  })
})

describe('dedupeResponses', () => {
  it('keeps the first copy of each requestId, in order', () => {
    const first = response({ requestId: 'a', agent: 'boba' })
    const copy = response({ requestId: 'a', agent: 'mochi' })
    const other = response({ requestId: 'b' })

    expect(dedupeResponses([first, other, copy])).toEqual([first, other])
  })

  it('returns an empty list for none', () => {
    expect(dedupeResponses([])).toEqual([])
  })
})
