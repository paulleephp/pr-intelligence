/**
 * lib/agent-metrics/collect.ts toResponseRecord and collect-all.ts (E2, #182): the records written
 * to metrics/agent-responses.jsonl, one per response, oldest first, checked by the strict schema.
 */
import { describe, expect, it } from 'vitest'
import { toResponseRecord } from '../agent-metrics/collect'
import { buildResponseRecords, toJsonLines } from '../agent-metrics/collect-all'
import type { TranscriptFile } from '../types/agent-metrics/collect'
import type { PendingResponse } from '../types/agent-metrics/metrics'
import { assistantLine, named, pending, record, T0, tokens } from './agent-metrics-fixtures'

const ISO_T0 = '2026-12-18T10:00:00.000Z'

const file = (overrides: Partial<TranscriptFile>): TranscriptFile => ({
  records: [],
  sidechain: false,
  ...overrides,
})

describe('toResponseRecord', () => {
  it('adds schemaVersion 1 and turns the times into ISO strings', () => {
    expect(toResponseRecord(pending({ startedAt: T0, endedAt: T0 + 2500 }))).toEqual({
      schemaVersion: 1,
      requestId: 'req-1',
      agent: 'boba',
      model: 'claude-opus-5-5',
      effort: 'medium',
      branch: 'sprint-7-t9',
      subagent: false,
      startedAt: ISO_T0,
      endedAt: '2026-12-18T10:00:02.500Z',
      tokens: tokens({ output: 100 }),
    })
  })

  it('keeps a null startedAt, model and effort null', () => {
    const response: PendingResponse = pending({ startedAt: null, model: null, effort: null })

    expect(toResponseRecord(response)).toMatchObject({
      startedAt: null,
      model: null,
      effort: null,
      endedAt: '2026-12-18T10:00:02.000Z',
    })
  })
})

describe('buildResponseRecords', () => {
  it('counts a response once across files, keeping the first copy', () => {
    const main = file({
      records: [named('boba'), record('user', 0), assistantLine('req-1', 2)],
    })
    const resumed = file({
      records: [named('mochi'), record('user', 1), assistantLine('req-1', 2)],
    })

    const records = buildResponseRecords([main, resumed])

    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({ requestId: 'req-1', agent: 'boba', startedAt: ISO_T0 })
  })

  it('sorts oldest first by endedAt, across files', () => {
    const records = buildResponseRecords([
      file({ records: [assistantLine('late', 30), assistantLine('mid', 20)] }),
      file({ records: [assistantLine('early', 10)], agent: 'boba', sidechain: true }),
    ])

    expect(records.map((r) => [r.requestId, r.subagent])).toEqual([
      ['early', true],
      ['mid', false],
      ['late', false],
    ])
  })

  it('writes every field the schema lists, and no other', () => {
    const [only] = buildResponseRecords([file({ records: [assistantLine('req-1', 1)] })])

    expect(Object.keys(only).sort()).toEqual(
      [
        'agent',
        'branch',
        'effort',
        'endedAt',
        'model',
        'requestId',
        'schemaVersion',
        'startedAt',
        'subagent',
        'tokens',
      ].sort(),
    )
  })

  it('fails the run on a record the schema rejects', () => {
    const negative = assistantLine('req-1', 1, { output: -5 })

    expect(() => buildResponseRecords([file({ records: [negative] })])).toThrow()
  })

  it('returns no records for no files', () => {
    expect(buildResponseRecords([])).toEqual([])
  })
})

describe('toJsonLines', () => {
  it('writes one JSON record per line, each ending in a newline', () => {
    const records = buildResponseRecords([
      file({ records: [assistantLine('a', 1), assistantLine('b', 2)] }),
    ])

    const text = toJsonLines(records)

    expect(text.endsWith('\n')).toBe(true)
    expect(text.split('\n')).toHaveLength(3)
    expect(
      text
        .trimEnd()
        .split('\n')
        .map((line) => JSON.parse(line)),
    ).toEqual(records)
  })

  it('writes nothing for no records', () => {
    expect(toJsonLines([])).toBe('')
  })
})
