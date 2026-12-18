/**
 * lib/agent-metrics/report.ts: formatMetrics (E2, #182). Plain text with '-' for null values,
 * k/M/B token counts and the per-task table marked PARTIAL.
 */
import { describe, expect, it } from 'vitest'
import { formatMetrics } from '../agent-metrics/report'
import type {
  AgentSummary,
  Distribution,
  MetricsReport,
  TaskSummary,
} from '../types/agent-metrics/metrics'
import { tokens } from './agent-metrics-fixtures'

const NONE: Distribution = { median: null, p90: null, mean: null }

const agent = (overrides: Partial<AgentSummary> = {}): AgentSummary => ({
  agent: 'boba',
  responses: 12,
  subagentResponses: 2,
  tokens: tokens(),
  outputPerResponse: { median: 150, p90: 900.4, mean: 210.6 },
  secondsPerResponse: { median: 4.25, p90: 30, mean: 7.04 },
  detachedShare: 0.333,
  ...overrides,
})

const task = (overrides: Partial<TaskSummary> = {}): TaskSummary => ({
  agent: 'boba',
  branch: 'e2-agent-metrics',
  responses: 5,
  subagentResponses: 0,
  tokens: tokens(),
  outputPerResponse: NONE,
  secondsPerResponse: NONE,
  spanHours: 2.26,
  ...overrides,
})

const report = (overrides: Partial<MetricsReport> = {}): MetricsReport => ({
  generatedAt: '2026-12-18T10:00:00.000Z',
  transcriptFiles: 7,
  agents: [],
  tasks: [],
  ...overrides,
})

/** The cells of the table row that starts with `first`, split on the column gaps. */
const cells = (text: string, first: string): string[] =>
  (text.split('\n').find((line) => line.startsWith(first)) ?? '').trim().split(/\s{2,}/)

describe('formatMetrics', () => {
  it('opens with the time, the file count and how to read the numbers', () => {
    const lines = formatMetrics(report()).split('\n')

    expect(lines[0]).toBe('Generated 2026-12-18T10:00:00.000Z from 7 transcript files.')
    expect(lines[1]).toMatch(/^Distributions are median\/p90\/mean\./)
  })

  it('heads the per-task table PARTIAL, after the per-agent table', () => {
    const text = formatMetrics(report())

    expect(text).toMatch(/^Per task branch: PARTIAL\./m)
    expect(text.indexOf('Per agent')).toBeLessThan(text.indexOf('Per task branch'))
  })

  it('prints an agent row: counts, tokens, distributions and the detached share', () => {
    const text = formatMetrics(
      report({
        agents: [
          agent({
            tokens: tokens({
              input: 999,
              output: 1500,
              cacheRead: 2_500_000,
              cacheWrite: 3_000_000_000,
              thinking: 0,
            }),
          }),
        ],
      }),
    )

    expect(cells(text, 'Agent')).toEqual([
      'Agent',
      'Resp',
      'Subagent',
      'Input',
      'Output',
      'Cache rd',
      'Cache wr',
      'Thinking',
      'Out/resp',
      'Sec/resp',
      'Detached',
    ])
    expect(cells(text, 'boba')).toEqual([
      'boba',
      '12',
      '2',
      '999',
      '1.5k',
      '2.5M',
      '3.0B',
      '0',
      '150/900/211',
      '4.3/30.0/7.0',
      '33%',
    ])
  })

  it.each<[number, string]>([
    [0, '0'],
    [999, '999'],
    [1000, '1.0k'],
    [12_345, '12.3k'],
    [1_000_000, '1.0M'],
    [1_000_000_000, '1.0B'],
    [12_000_000_000, '12.0B'],
    // A value that rounds to 1.0 of a unit takes that unit, never "1000.0" of the one below.
    [999_499, '999.5k'],
    [999_500, '1.0M'],
    [999_999, '1.0M'],
    [999_499_999, '999.5M'],
    [999_950_000, '1.0B'],
  ])('compacts %i tokens as %s', (input, expected) => {
    const text = formatMetrics(report({ agents: [agent({ tokens: tokens({ input }) })] }))

    expect(cells(text, 'boba')[3]).toBe(expected)
  })

  it("prints '-' for null distributions, and a task row with its hours", () => {
    const text = formatMetrics(report({ tasks: [task()] }))

    expect(cells(text, 'Agent branch').at(-1)).toBe('Hours')
    expect(cells(text, 'boba e2-agent-metrics')).toEqual([
      'boba e2-agent-metrics',
      '5',
      '0',
      '0',
      '0',
      '0',
      '0',
      '0',
      '-/-/-',
      '-/-/-',
      '2.3',
    ])
  })

  it('right-aligns numbers and widens columns to the longest cell', () => {
    const text = formatMetrics(
      report({
        agents: [
          agent({ agent: 'banh-mi', responses: 1234 }),
          agent({ agent: 'boba', responses: 5 }),
        ],
      }),
    )
    const rows = text.split('\n').filter((line) => /^(banh-mi|boba) /.test(line))

    expect(rows).toHaveLength(2)
    expect(rows[0].startsWith('banh-mi  1234')).toBe(true)
    expect(rows[1].startsWith('boba        5')).toBe(true)
  })

  it('has only the headers when there are no agents or tasks', () => {
    const text = formatMetrics(report())

    expect(cells(text, 'Agent').length).toBe(11)
    expect(text.endsWith('\n')).toBe(true)
  })
})
