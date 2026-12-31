/**
 * scripts/ai-eval/part2/run.ts with --yes: the records it writes, failed calls, the order and
 * number of calls at once, and the totals. Fakes as in run.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import type { PrBatch } from '../batches'
import { EVAL_PROMPT_VERSION } from '../prompt'
import { runPart2 } from '../run'
import type { RunRecord } from '../types'
import { answering, evalCase, usage } from './run-fixtures'

const { assess, toEvalCases, writeJsonl, rmSync } = vi.hoisted(() => ({
  assess: vi.fn(),
  toEvalCases: vi.fn(),
  writeJsonl: vi.fn(),
  rmSync: vi.fn(),
}))
vi.mock('node:fs', () => ({ rmSync }))
vi.mock('../claude', async (original) => ({
  ...(await original<typeof import('../claude')>()),
  assess,
}))
vi.mock('../cases', () => ({ readCases: () => [], toEvalCases }))
vi.mock('../other-files', async (original) => ({
  ...(await original<typeof import('../other-files')>()),
  readPrFiles: () => new Map(),
}))
vi.mock('../../data-files', () => ({
  DATA_DIR: '/data',
  DATA_FILES_PART2: {
    run: (run: number) => `part2-run${run}.jsonl`,
    experiment: (run: number) => `part2-run${run}-experiment.json`,
  },
  writeJsonl,
}))

const CASES = [evalCase(1), evalCase(2), evalCase(3)]
let log: MockInstance<typeof console.log>
const printed = (): string => log.mock.calls.map((call: unknown[]) => call.join(' ')).join('\n')
const written = (): RunRecord[] => writeJsonl.mock.calls[0][1]

beforeEach(() => {
  vi.resetAllMocks()
  log = vi.spyOn(console, 'log').mockImplementation(() => {})
  toEvalCases.mockReturnValue(CASES)
  assess.mockImplementation(answering('confirmed'))
})
afterEach(() => {
  log.mockRestore()
})

describe('runPart2', () => {
  describe('with --yes', () => {
    it('records the case fields, the answer, the call and the scores that apply', async () => {
      toEvalCases.mockReturnValue([evalCase(1), evalCase(2, 'likely-harmless')])
      assess.mockImplementation(answering('likely-harmless'))

      await runPart2(1, true)

      expect(written()).toEqual([
        {
          n: 1,
          source: 'hand-written',
          ruleId: 'R016',
          context: 5,
          promptVersion: EVAL_PROMPT_VERSION,
          wholePatch: true,
          label: 'confirmed',
          verdict: 'likely-harmless',
          ...usage('hand-written:1'),
          scores: { accuracy: 0, confident_wrong: 1 },
        },
        expect.objectContaining({ n: 2, scores: { accuracy: 1 } }),
      ])
    })

    it("records a failed call as an error for each of the PR's findings, and goes on", async () => {
      toEvalCases.mockReturnValue([
        evalCase(1, 'confirmed', 'pr'),
        evalCase(2, 'confirmed', 'pr'),
        evalCase(3),
      ])
      assess.mockRejectedValueOnce(new Error('claude -p failed (exit 1)'))

      await runPart2(1, true)

      expect(written()[0]).toEqual({
        n: 1,
        source: 'hand-written',
        ruleId: 'R016',
        context: 5,
        promptVersion: EVAL_PROMPT_VERSION,
        wholePatch: true,
        label: 'confirmed',
        verdict: 'error',
        explanation: 'Error: claude -p failed (exit 1)',
        scores: {},
      })
      expect(written().map((r) => r.verdict)).toEqual(['error', 'error', 'confirmed'])
    })

    it('writes the records in case order, whatever order the answers come in', async () => {
      const delays: Record<string, number> = { 'hand-written:1': 30, 'hand-written:3': 10 }
      assess.mockImplementation(async (batch: PrBatch) => {
        await new Promise((resolve) => setTimeout(resolve, delays[batch.pr] ?? 0))
        return answering('confirmed')(batch)
      })

      await runPart2(1, true)

      expect(written().map((r) => r.n)).toEqual([1, 2, 3])
    })

    it('makes at most 5 calls at once', async () => {
      toEvalCases.mockReturnValue(Array.from({ length: 12 }, (_, i) => evalCase(i + 1)))
      let active = 0
      let most = 0
      assess.mockImplementation(async (batch: PrBatch) => {
        active++
        most = Math.max(most, active)
        await new Promise((resolve) => setTimeout(resolve, 1))
        active--
        return answering('confirmed')(batch)
      })

      await runPart2(1, true)

      expect(assess).toHaveBeenCalledTimes(12)
      expect(most).toBe(5)
    })

    it('prints totals for the answered calls only, each call once', async () => {
      toEvalCases.mockReturnValue([
        evalCase(1, 'confirmed', 'pr'),
        evalCase(2, 'confirmed', 'pr'),
        evalCase(3),
        evalCase(4),
      ])
      assess.mockImplementation(async (batch: PrBatch) => {
        if (batch.pr === 'hand-written:4') throw new Error('timeout')
        return answering('confirmed')(batch)
      })

      await runPart2(1, true)

      const totals = printed().slice(printed().indexOf('Totals'))
      expect(totals).toContain('Totals for 2 of 3 calls')
      expect(totals).toMatch(/Input tokens\s+2,000/)
      expect(totals).toMatch(/Cache write tokens\s+200/)
      expect(totals).toMatch(/Cache read tokens\s+400/)
      expect(totals).toMatch(/Output tokens\s+100/)
      expect(totals).toMatch(/Cost \(total_cost_usd\)\s+\$0\.0200/)
    })
  })
})
