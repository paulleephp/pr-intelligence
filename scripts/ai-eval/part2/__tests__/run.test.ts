/**
 * scripts/ai-eval/part2/run.ts (S7.2-T13): the ask step, one call per PR since S7.2-T19. The
 * cases, the `claude -p` call and the file write are faked; the batching and scoring are real.
 */
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { excerptOf } from '@/lib/llm/snippet'
import type { PrBatch } from '../batches'
import type { EvalCase } from '../cases'
import type { Assessment } from '../claude'
import { EVAL_PROMPT_VERSION } from '../prompt'
import { runPart2 } from '../run'
import type { RunRecord, Verdict } from '../types'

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

// A one-line excerpt for a fixture case; the batching merges it like a real one.
const excerptFor = (n: number) => {
  const excerpt = excerptOf(
    `@@ -0,0 +${n},1 @@\n+eval(code)`,
    { evidence: 'eval(code)', line: n },
    0,
  )
  if (!excerpt) throw new Error('no excerpt')
  return excerpt
}

/** A case; each is its own PR unless `pr` says otherwise. */
const evalCase = (n: number, label: Verdict = 'confirmed', pr = `hand-written:${n}`): EvalCase => ({
  id: String(n),
  input: {
    pr: { title: 'Add login' },
    area: 'code execution and HTML rendering',
    finding: { id: String(n), file: `src/${n}.ts`, line: { side: 'added', number: n } },
    snippet: '[1] +eval(code)',
  },
  expected: { label },
  metadata: { n, source: 'hand-written', pr, ruleId: 'R016', context: 5, reason: 'why' },
  excerpt: excerptFor(n),
})

/** One call's usage: 1,000 input, 100 cache-write, 200 cache-read, 50 output tokens, $0.01. */
const usage = (call: string) => ({
  call,
  servedBy: 'claude-opus-5-5',
  inputTokens: 1_000,
  cacheCreationInputTokens: 100,
  cacheReadInputTokens: 200,
  outputTokens: 50,
  costUsd: 0.01,
  durationMs: 1,
})

/** Answers every sent finding of the PR with `verdict`. */
const answering =
  (verdict: Verdict) =>
  async (batch: PrBatch): Promise<Assessment> => ({
    usage: usage(batch.pr),
    answers: Object.fromEntries(batch.sent.map((c) => [c.id, { verdict }])),
  })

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
