/**
 * scripts/ai-eval/part2/run.ts (S7.2-T13): the ask step, one call per PR since S7.2-T19. The
 * cases, the `claude -p` call and the file write are faked; the batching and scoring are real.
 * The records it writes and the totals: run.records.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { runPart2 } from '../run'
import type { RunRecord } from '../types'
import { answering, evalCase } from './run-fixtures'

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
  describe('the arguments', () => {
    it.each([0, 6])('refuses run %i', async (run) => {
      await expect(runPart2(run, true)).rejects.toThrow('Pass --run 1 to 5')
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

      expect(printed()).toContain('3 PRs, 3 findings at ±5 on claude-opus-5-5, one call per PR')
      expect(printed()).toContain('claude -p --output-format json')
      expect(printed()).toContain('--tools ""')
      expect(printed()).toContain('hand-written: #2 (')
      expect(printed()).toContain('Nothing was sent')
      expect(assess).not.toHaveBeenCalled()
      expect(writeJsonl).not.toHaveBeenCalled()
      expect(rmSync).not.toHaveBeenCalled()
    })

    it('lists the findings the cap leaves out', async () => {
      toEvalCases.mockReturnValue([1, 2, 3, 4, 5, 6].map((n) => evalCase(n, 'confirmed', 'pr')))

      await runPart2(1, false)

      expect(printed()).toContain('1 PRs, 5 findings')
      expect(printed()).toContain('left out by the cap: #6')
    })

    it('plans only the first PRs with --limit', async () => {
      await runPart2(1, false, 2)

      expect(printed()).toContain('2 PRs, 2 findings at ±5')
      expect(printed()).not.toContain('#3')
    })
  })

  describe('with --yes', () => {
    it('asks about each PR at the run context and writes its file', async () => {
      await runPart2(2, true)

      expect(assess).toHaveBeenCalledTimes(3)
      expect(assess).toHaveBeenCalledWith(expect.objectContaining({ sent: [CASES[0]] }), 15)
      expect(writeJsonl).toHaveBeenCalledWith('part2-run2.jsonl', expect.any(Array))
      expect(printed()).toContain('upload-cli.mts --run 2')
    })

    it('asks once for all the findings of a PR, and writes one line per finding', async () => {
      toEvalCases.mockReturnValue([evalCase(1, 'confirmed', 'pr'), evalCase(2, 'confirmed', 'pr')])

      await runPart2(1, true)

      expect(assess).toHaveBeenCalledOnce()
      expect(written().map((r) => [r.n, 'call' in r && r.call])).toEqual([
        [1, 'pr'],
        [2, 'pr'],
      ])
    })

    it("deletes the last upload's experiment file after writing the answers", async () => {
      await runPart2(2, true)

      expect(rmSync).toHaveBeenCalledWith('/data/part2-run2-experiment.json', { force: true })
      expect(rmSync.mock.invocationCallOrder[0]).toBeGreaterThan(
        writeJsonl.mock.invocationCallOrder[0],
      )
    })

    it('asks only the first PRs with --limit', async () => {
      await runPart2(1, true, 2)

      expect(written().map((r) => r.n)).toEqual([1, 2])
    })
  })
})
