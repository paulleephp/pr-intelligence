/**
 * scripts/ai-eval/part2/upload.ts (S7.2-T13): the upload step. The run file, the cases, Braintrust
 * and the experiment file are faked; nothing is sent. The cases are batched per PR for real, as
 * run.ts sent them (S7.2-T19); each case here is its own PR.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { excerptOf } from '@/lib/llm/snippet'
import type { EvalCase } from '../cases'
import { EVAL_PROMPT_VERSION } from '../prompt'
import type { RunRecord } from '../types'
import { uploadPart2 } from '../upload'

const { init, log, flush, summarize, readJsonl, writeJson, toEvalCases, ensureHumanReviewScore } =
  vi.hoisted(() => ({
    init: vi.fn(),
    log: vi.fn(),
    flush: vi.fn(),
    summarize: vi.fn(),
    readJsonl: vi.fn(),
    writeJson: vi.fn(),
    toEvalCases: vi.fn(),
    ensureHumanReviewScore: vi.fn(),
  }))
vi.mock('braintrust', () => ({ init }))
vi.mock('../../data-files', () => ({
  DATA_FILES_PART2: {
    cases: 'part2-cases.jsonl',
    run: (run: number) => `part2-run${run}.jsonl`,
    experiment: (run: number) => `part2-run${run}-experiment.json`,
  },
  readJsonl,
  writeJson,
}))
vi.mock('../cases', () => ({ readCases: () => [], toEvalCases }))
vi.mock('../other-files', async (original) => ({
  ...(await original<typeof import('../other-files')>()),
  readPrFiles: () => new Map(),
}))
vi.mock('../human-review', () => ({ ensureHumanReviewScore }))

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

const evalCase = (n: number): EvalCase => ({
  id: String(n),
  input: {
    pr: { title: 'Add login' },
    area: 'code execution and HTML rendering',
    finding: { id: String(n), file: `src/${n}.ts`, line: { side: 'added', number: n } },
    snippet: '[1] +eval(code)',
  },
  expected: { label: 'confirmed' },
  metadata: {
    n,
    source: 'hand-written',
    pr: `hand-written:${n}`,
    ruleId: 'R016',
    context: 15,
    reason: 'why',
  },
  excerpt: excerptFor(n),
})

const CASE_FIELDS = {
  source: 'hand-written',
  ruleId: 'R016',
  context: 15,
  label: 'confirmed',
} as const

const OUTPUT = {
  verdict: 'confirmed',
  explanation: 'It runs user input.',
  call: 'hand-written:1',
  servedBy: 'claude-opus-5-5',
  inputTokens: 10,
  cacheCreationInputTokens: 20,
  cacheReadInputTokens: 30,
  outputTokens: 40,
  costUsd: 0.01,
  durationMs: 5,
} as const

const answered = (n: number): RunRecord => ({
  n,
  ...CASE_FIELDS,
  ...OUTPUT,
  scores: { accuracy: 1, confident_wrong: 0 },
})

const answeredBy =
  (promptVersion: string) =>
  (n: number): RunRecord => ({ ...answered(n), promptVersion })

const failed = (n: number): RunRecord => ({
  n,
  ...CASE_FIELDS,
  verdict: 'error',
  explanation: 'Error: timeout',
  scores: {},
})

const SUMMARY = {
  projectId: 'p1',
  experimentName: 'part2-run2',
  experimentId: 'e1',
  experimentUrl: 'https://braintrust.example/e1',
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.stubEnv('BRAINTRUST_API_KEY', 'key')
  toEvalCases.mockReturnValue([evalCase(1), evalCase(2)])
  readJsonl.mockReturnValue([answered(1), failed(2)])
  init.mockReturnValue({ log, flush, summarize })
  summarize.mockResolvedValue(SUMMARY)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('uploadPart2', () => {
  describe('before anything is sent', () => {
    it('reads the run file and rebuilds the cases at its context', async () => {
      await uploadPart2(2)

      expect(readJsonl).toHaveBeenCalledWith('part2-run2.jsonl')
      expect(toEvalCases).toHaveBeenCalledWith([], 15)
    })

    it('throws on a file with no answers', async () => {
      readJsonl.mockReturnValue([])

      await expect(uploadPart2(2)).rejects.toThrow('No answers in part2-run2.jsonl')
      expect(init).not.toHaveBeenCalled()
    })

    it('throws without BRAINTRUST_API_KEY', async () => {
      vi.stubEnv('BRAINTRUST_API_KEY', '')

      await expect(uploadPart2(2)).rejects.toThrow('Set BRAINTRUST_API_KEY')
      expect(init).not.toHaveBeenCalled()
    })

    it("throws on a record whose case isn't in the set", async () => {
      readJsonl.mockReturnValue([answered(1), answered(9)])

      await expect(uploadPart2(2)).rejects.toThrow("Case #9 isn't in part2-cases.jsonl")
    })
  })

  describe('the experiment', () => {
    it('is named for the run, context and prompt, with the model in its metadata', async () => {
      readJsonl.mockReturnValue([1, 2].map(answeredBy(EVAL_PROMPT_VERSION)))

      await uploadPart2(2)

      expect(init).toHaveBeenCalledWith({
        project: 'pr-intelligence-ai-eval',
        experiment: `part2-run2-context15-prompt${EVAL_PROMPT_VERSION}`,
        metadata: {
          model: 'claude-opus-5-5',
          context: 15,
          run: 2,
          promptVersion: EVAL_PROMPT_VERSION,
        },
      })
    })

    it("names a file from before the version was recorded prompt 5, whatever today's prompt is", async () => {
      await uploadPart2(2)

      expect(init).toHaveBeenCalledWith(
        expect.objectContaining({
          experiment: 'part2-run2-context15-prompt5',
          metadata: expect.objectContaining({ promptVersion: '5' }),
        }),
      )
    })

    it('refuses a file whose records come from two prompts', async () => {
      readJsonl.mockReturnValue([answered(1), answeredBy('6')(2)])

      await expect(uploadPart2(2)).rejects.toThrow('prompts 5 and 6')
      expect(init).not.toHaveBeenCalled()
    })

    it('says --limit in its name and metadata when the file has fewer PRs than the set', async () => {
      readJsonl.mockReturnValue([answered(1)])

      await uploadPart2(2)

      expect(init).toHaveBeenCalledWith(
        expect.objectContaining({
          experiment: 'part2-run2-context15-prompt5-limit1',
          metadata: expect.objectContaining({ limit: 1 }),
        }),
      )
    })
  })

  describe('the rows', () => {
    it("logs an answer with the case's input, labels and metadata and the record's scores", async () => {
      await uploadPart2(2)

      expect(log).toHaveBeenNthCalledWith(1, {
        input: evalCase(1).input,
        output: OUTPUT,
        expected: evalCase(1).expected,
        scores: answered(1).scores,
        metadata: evalCase(1).metadata,
      })
    })

    it('logs a failed call with no output and the failure as its error', async () => {
      await uploadPart2(2)

      expect(log).toHaveBeenNthCalledWith(2, {
        input: evalCase(2).input,
        output: null,
        expected: evalCase(2).expected,
        scores: {},
        metadata: evalCase(2).metadata,
        error: 'Error: timeout',
      })
    })
  })

  describe('afterwards', () => {
    it('flushes the rows before it asks for the summary', async () => {
      await uploadPart2(2)

      expect(flush).toHaveBeenCalledOnce()
      expect(flush.mock.invocationCallOrder[0]).toBeGreaterThan(log.mock.invocationCallOrder[1])
      expect(flush.mock.invocationCallOrder[0]).toBeLessThan(summarize.mock.invocationCallOrder[0])
    })

    it('adds the human-review score and writes the experiment file', async () => {
      await uploadPart2(2)

      expect(ensureHumanReviewScore).toHaveBeenCalledWith('p1')
      expect(writeJson).toHaveBeenCalledWith('part2-run2-experiment.json', {
        name: 'part2-run2',
        id: 'e1',
        url: 'https://braintrust.example/e1',
      })
    })

    it('skips the score without a project and leaves out an id and URL it was not given', async () => {
      summarize.mockResolvedValue({ experimentName: 'part2-run2' })

      await uploadPart2(2)

      expect(ensureHumanReviewScore).not.toHaveBeenCalled()
      expect(writeJson).toHaveBeenCalledWith('part2-run2-experiment.json', { name: 'part2-run2' })
    })
  })
})
