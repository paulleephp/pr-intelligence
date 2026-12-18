/** lib/agent-metrics/summarize.ts (E2, #182): per-agent totals and the partial per-task rows. */
import { describe, expect, it } from 'vitest'
import { summarize } from '../agent-metrics/summarize'
import { response, T0, tokens } from './agent-metrics-fixtures'

const HOUR = 3_600_000

describe('summarize', () => {
  it('counts files and stamps the time it was generated', () => {
    const report = summarize([], 3)

    expect(report).toMatchObject({ transcriptFiles: 3, agents: [], tasks: [] })
    expect(Number.isNaN(Date.parse(report.generatedAt))).toBe(false)
  })

  it('totals each agent, sorted by name, with subagent responses and the detached share', () => {
    const { agents } = summarize(
      [
        response({ requestId: '1', agent: 'takoyaki', tokens: tokens({ output: 10 }) }),
        response({ requestId: '2', agent: 'boba', branch: '(detached)', latencyMs: 1000 }),
        response({ requestId: '3', agent: 'boba', sidechain: true, latencyMs: null }),
        response({ requestId: '4', agent: 'boba', branch: '(detached)', latencyMs: 3000 }),
        response({ requestId: '5', agent: 'boba', tokens: tokens({ input: 5, output: 500 }) }),
      ],
      1,
    )

    expect(agents.map((a) => a.agent)).toEqual(['boba', 'takoyaki'])
    expect(agents[0]).toEqual({
      agent: 'boba',
      responses: 4,
      subagentResponses: 1,
      tokens: tokens({ input: 5, output: 800 }),
      outputPerResponse: { median: 100, p90: 500, mean: 200 },
      secondsPerResponse: { median: 2, p90: 3, mean: 2 },
      detachedShare: 0.5,
    })
  })

  it('gives null seconds when no response has a latency', () => {
    const { agents } = summarize([response({ latencyMs: null })], 1)

    expect(agents[0].secondsPerResponse).toEqual({ median: null, p90: null, mean: null })
  })

  it.each(['(detached)', '(none)', 'sprint-7', 'sprint-12', 'staging', 'main'])(
    'leaves %s out of the task rows',
    (branch) => {
      const report = summarize([response({ branch })], 1)

      expect(report.tasks).toEqual([])
      expect(report.agents).toHaveLength(1)
    },
  )

  it.each(['sprint-7-t9', 'e1-rule-eval', 'sprint-7-d20', 'mainline'])(
    'keeps %s as a task row',
    (branch) => {
      expect(summarize([response({ branch })], 1).tasks.map((t) => t.branch)).toEqual([branch])
    },
  )

  it('has one row per agent and branch, sorted by agent then branch', () => {
    const { tasks } = summarize(
      [
        response({ requestId: '1', agent: 'kimchi', branch: 'sprint-7-t9' }),
        response({ requestId: '2', agent: 'boba', branch: 'sprint-7-t9' }),
        response({ requestId: '3', agent: 'boba', branch: 'e2-agent-metrics' }),
        response({ requestId: '4', agent: 'boba', branch: 'sprint-7-t9' }),
      ],
      1,
    )

    expect(tasks.map((t) => [t.agent, t.branch, t.responses])).toEqual([
      ['boba', 'e2-agent-metrics', 1],
      ['boba', 'sprint-7-t9', 2],
      ['kimchi', 'sprint-7-t9', 1],
    ])
  })

  it('spans a task from the first start to the last end, whatever the order', () => {
    const { tasks } = summarize(
      [
        response({ requestId: '1', start: T0 + 2 * HOUR, end: T0 + 2.5 * HOUR }),
        response({ requestId: '2', start: T0, end: T0 + HOUR }),
        response({ requestId: '3', start: T0 + HOUR, end: T0 + 3 * HOUR }),
      ],
      1,
    )

    expect(tasks[0].spanHours).toBe(3)
  })

  it('counts subagent responses in the task row too', () => {
    const { tasks } = summarize(
      [response({ requestId: '1' }), response({ requestId: '2', sidechain: true })],
      1,
    )

    expect(tasks[0]).toMatchObject({ responses: 2, subagentResponses: 1 })
  })
})
