/**
 * scripts/ai-eval/part2/run.ts (S7.2-T13): the ask step. The cases, the `claude -p` call and the
 * file write are faked; the scoring is the real one.
 */
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import type { EvalCase } from '../cases'
import { runPart2 } from '../run'
import type { CaseOutput, RunRecord, Verdict } from '../types'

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
vi.mock('../../data-files', () => ({
  DATA_DIR: '/data',
  DATA_FILES_PART2: {
    run: (run: number) => `part2-run${run}.jsonl`,
    experiment: (run: number) => `part2-run${run}-experiment.json`,
  },
  writeJsonl,
}))

const evalCase = (n: number, label: Verdict = 'confirmed'): EvalCase => ({
  id: String(n),
  input: {
    title: 'Add login',
    ruleId: 'R007',
    condition: 'eval() call',
    filename: `src/${n}.ts`,
    snippet: '+ eval(code)',
  },
  expected: { label, labelSnippetOnly: label },
  metadata: { n, source: 'hand-written', context: 5, reason: 'why' },
})

/** An answer: 1,000 input, 100 cache-write, 200 cache-read, 50 output tokens, $0.01. */
const answer = (verdict: CaseOutput['verdict']): CaseOutput => ({
  verdict,
  servedBy: 'claude-opus-5-5',
  inputTokens: 1_000,
  cacheCreationInputTokens: 100,
  cacheReadInputTokens: 200,
  outputTokens: 50,
  costUsd: 0.01,
  durationMs: 1,
})

const CASES = [evalCase(1), evalCase(2), evalCase(3)]
let log: MockInstance<typeof console.log>
const printed = (): string => log.mock.calls.map((call: unknown[]) => call.join(' ')).join('\n')
const written = (): RunRecord[] => writeJsonl.mock.calls[0][1]

beforeEach(() => {
  vi.resetAllMocks()
  log = vi.spyOn(console, 'log').mockImplementation(() => {})
  toEvalCases.mockReturnValue(CASES)
  assess.mockResolvedValue(answer('confirmed'))
})
afterEach(() => {
  log.mockRestore()
})

describe('runPart2', () => {
  describe('the arguments', () => {
    it.each([0, 4])('refuses run %i', async (run) => {
      await expect(runPart2(run, true)).rejects.toThrow('Pass --run 1, 2 or 3')
      expect(toEvalCases).not.toHaveBeenCalled()
    })

    it.each([0, -1, 1.5, Number.NaN])('refuses --limit %s', async (limit) => {
      await expect(runPart2(1, true, limit)).rejects.toThrow('Pass --limit')
      expect(assess).not.toHaveBeenCalled()
    })

    it.each([
      [1, 5],
      [2, 15],
      [3, 5],
    ])('cuts the snippets for run %i at ±%i', async (run, context) => {
      await runPart2(run, false)

      expect(toEvalCases).toHaveBeenCalledWith([], context)
    })
  })

  describe('without --yes', () => {
    it('prints the plan and sends and writes nothing', async () => {
      await runPart2(1, false)

      expect(printed()).toContain('3 cases at ±5 on claude-opus-5-5')
      expect(printed()).toContain('claude -p --output-format json')
      expect(printed()).toContain('--tools ""')
      expect(printed()).toContain('#2 R007 src/2.ts (')
      expect(printed()).toContain('Nothing was sent')
      expect(assess).not.toHaveBeenCalled()
      expect(writeJsonl).not.toHaveBeenCalled()
      expect(rmSync).not.toHaveBeenCalled()
    })

    it('plans only the first cases with --limit', async () => {
      await runPart2(1, false, 2)

      expect(printed()).toContain('2 cases at ±5')
      expect(printed()).not.toContain('#3 R007')
    })
  })

  describe('with --yes', () => {
    it('asks about each case at the run context and writes its file', async () => {
      await runPart2(2, true)

      expect(assess).toHaveBeenCalledTimes(3)
      expect(assess).toHaveBeenCalledWith(CASES[0].input, 15)
      expect(writeJsonl).toHaveBeenCalledWith('part2-run2.jsonl', expect.any(Array))
      expect(printed()).toContain('upload-cli.mts --run 2')
    })

    it("deletes the last upload's experiment file after writing the answers", async () => {
      await runPart2(2, true)

      expect(rmSync).toHaveBeenCalledWith('/data/part2-run2-experiment.json', { force: true })
      expect(rmSync.mock.invocationCallOrder[0]).toBeGreaterThan(
        writeJsonl.mock.invocationCallOrder[0],
      )
    })

    it('asks only the first cases with --limit', async () => {
      await runPart2(1, true, 2)

      expect(written().map((r) => r.n)).toEqual([1, 2])
    })

    it('records the case fields, the answer and the scores that apply', async () => {
      toEvalCases.mockReturnValue([evalCase(1), evalCase(2, 'likely-harmless')])
      assess.mockResolvedValue(answer('likely-harmless'))

      await runPart2(1, true)

      expect(written()).toEqual([
        {
          n: 1,
          source: 'hand-written',
          ruleId: 'R007',
          context: 5,
          label: 'confirmed',
          labelSnippetOnly: 'confirmed',
          ...answer('likely-harmless'),
          scores: { accuracy: 0, accuracy_snippet_only: 0, confident_wrong: 1 },
        },
        expect.objectContaining({ n: 2, scores: { accuracy: 1, accuracy_snippet_only: 1 } }),
      ])
    })

    it('records a failed call as an error with no scores, and goes on', async () => {
      assess.mockRejectedValueOnce(new Error('claude -p failed (exit 1)'))

      await runPart2(1, true)

      expect(written()[0]).toEqual({
        n: 1,
        source: 'hand-written',
        ruleId: 'R007',
        context: 5,
        label: 'confirmed',
        labelSnippetOnly: 'confirmed',
        verdict: 'error',
        explanation: 'Error: claude -p failed (exit 1)',
        scores: {},
      })
      expect(written().map((r) => r.verdict)).toEqual(['error', 'confirmed', 'confirmed'])
    })

    it('writes the records in case order, whatever order the answers come in', async () => {
      const delays: Record<string, number> = { 'src/1.ts': 30, 'src/2.ts': 0, 'src/3.ts': 10 }
      assess.mockImplementation(async (input: EvalCase['input']) => {
        await new Promise((resolve) => setTimeout(resolve, delays[input.filename]))
        return answer('confirmed')
      })

      await runPart2(1, true)

      expect(written().map((r) => r.n)).toEqual([1, 2, 3])
    })

    it('makes at most 5 calls at once', async () => {
      toEvalCases.mockReturnValue(Array.from({ length: 12 }, (_, i) => evalCase(i + 1)))
      let active = 0
      let most = 0
      assess.mockImplementation(async () => {
        active++
        most = Math.max(most, active)
        await new Promise((resolve) => setTimeout(resolve, 1))
        active--
        return answer('confirmed')
      })

      await runPart2(1, true)

      expect(assess).toHaveBeenCalledTimes(12)
      expect(most).toBe(5)
    })

    it('prints totals for the answered calls only', async () => {
      assess.mockRejectedValueOnce(new Error('timeout'))

      await runPart2(1, true)

      const totals = printed().slice(printed().indexOf('Totals'))
      expect(totals).toContain('Totals for 2 of 3 cases')
      expect(totals).toMatch(/Input tokens\s+2,000/)
      expect(totals).toMatch(/Cache write tokens\s+200/)
      expect(totals).toMatch(/Cache read tokens\s+400/)
      expect(totals).toMatch(/Output tokens\s+100/)
      expect(totals).toMatch(/Cost \(total_cost_usd\)\s+\$0\.0200/)
    })
  })
})
