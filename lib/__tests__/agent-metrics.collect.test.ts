/**
 * lib/agent-metrics/collect.ts (E2, #182): agentNameOf, collectResponses and dedupeResponses, on
 * in-memory records only. Times are ms here; toResponseRecord makes them ISO
 * (agent-metrics.records.test.ts).
 */
import { describe, expect, it } from 'vitest'
import { agentNameOf, collectResponses, dedupeResponses } from '../agent-metrics/collect'
import type { TranscriptRecord } from '../types/agent-metrics/metrics'
import { assistantLine, named, pending, record, T0, tokens } from './agent-metrics-fixtures'

const collect = (records: TranscriptRecord[], agent?: string, sidechain = false) =>
  collectResponses({ records, agent, sidechain })

const at = (seconds: number): number => T0 + seconds * 1000

const startedAts = (records: TranscriptRecord[]) =>
  collect(records).map((r) => [r.requestId, r.startedAt])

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
  it('merges lines with the same requestId: first line for effort, last for tokens and end', () => {
    const [merged, ...rest] = collect([
      named('boba'),
      record('user', 0),
      assistantLine('req-1', 2, { output: 10 }, { effort: 'high' }),
      assistantLine('req-1', 5, { output: 300, thinking: 40 }, { effort: 'low' }),
    ])

    expect(rest).toEqual([])
    expect(merged).toEqual({
      requestId: 'req-1',
      agent: 'boba',
      model: 'claude-opus-5-5',
      effort: 'high',
      branch: 'sprint-7-t9',
      subagent: false,
      startedAt: at(0),
      endedAt: at(5),
      tokens: tokens({ output: 300, thinking: 40 }),
    })
  })

  it('starts a response at the user, assistant or system record before its first line', () => {
    expect(
      startedAts([
        record('user', 0),
        assistantLine('req-1', 3),
        record('system', 10),
        record('progress', 11),
        assistantLine('req-2', 12),
        assistantLine('req-3', 20),
      ]),
    ).toEqual([
      ['req-1', at(0)],
      ['req-2', at(10)],
      ['req-3', at(12)],
    ])
  })

  it('gives a null startedAt when nothing comes before the response', () => {
    expect(startedAts([assistantLine('req-1', 4)])).toEqual([['req-1', null]])
  })

  it('ignores records of other types and records with no timestamp', () => {
    expect(
      startedAts([
        record('user', null),
        record('summary', 1),
        assistantLine('req-1', 3),
        { ...assistantLine('req-2', 4), timestamp: null },
        { ...assistantLine('req-3', 5), type: 'progress' },
      ]),
    ).toEqual([['req-1', null]])
  })

  // banh-mi, #182: Claude Code writes its own error and interrupt notices as assistant lines.
  it('skips <synthetic> lines: no response, and startedAt does not move', () => {
    expect(
      startedAts([
        record('user', 0),
        assistantLine('synthetic-1', 2, { output: 5 }, { model: '<synthetic>' }),
        assistantLine('req-1', 4),
        assistantLine('synthetic-2', 6, {}, { model: '<synthetic>', tokens: undefined }),
        assistantLine('req-2', 9),
      ]),
    ).toEqual([
      ['req-1', at(0)],
      ['req-2', at(4)],
    ])
  })

  it('treats an assistant line with no requestId or no usage as the turn before a response', () => {
    expect(
      startedAts([
        { ...assistantLine('ignored', 1), requestId: undefined },
        assistantLine('req-1', 4),
        { ...assistantLine('no-usage', 6), tokens: undefined },
        assistantLine('req-2', 7),
      ]),
    ).toEqual([
      ['req-1', at(1)],
      ['req-2', at(6)],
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

  it('uses null for a missing model or effort', () => {
    const [first] = collect([assistantLine('req-1', 1, {}, { model: undefined })])

    expect(first).toMatchObject({ model: null, effort: null })
  })

  it('uses the agent override and marks a subagent file', () => {
    const [first] = collect([named('kimchi'), assistantLine('req-1', 1)], 'boba', true)

    expect(first).toMatchObject({ agent: 'boba', subagent: true })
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
    const first = pending({ requestId: 'a', agent: 'boba' })
    const copy = pending({ requestId: 'a', agent: 'mochi' })
    const other = pending({ requestId: 'b' })

    expect(dedupeResponses([first, other, copy])).toEqual([first, other])
  })

  it('returns an empty list for none', () => {
    expect(dedupeResponses([])).toEqual([])
  })
})
