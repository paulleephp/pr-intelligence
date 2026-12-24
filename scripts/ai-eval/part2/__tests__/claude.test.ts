/**
 * scripts/ai-eval/part2/claude.ts (S7.2-T13): one `claude -p` call per PR since S7.2-T19. The
 * child process is faked, so no call is made: it answers with Claude Code's `--output-format json`
 * result, whose text is Claude's JSON answer for the PR's findings.
 */
import { EventEmitter } from 'node:events'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PrBatch } from '../batches'
import type { EvalCase } from '../cases'
import { assess, CLAUDE_ARGS, messageFor } from '../claude'
import { MODEL } from '../constants'

const spawn = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', () => ({ spawn }))

// A PR with two findings; assess reads only the request and the sent cases' ids.
const BATCH = {
  pr: 'https://github.com/o/r/pull/1',
  source: 'https://github.com/o/r/pull/1',
  request: {
    pr: { title: 'Add login' },
    areas: [
      {
        area: 'code execution and HTML rendering',
        findings: ['1', '2'].map((id) => ({
          id,
          file: 'src/a.ts',
          line: { side: 'added' as const, number: Number(id) },
        })),
      },
    ],
    snippets: [{ file: 'src/a.ts', text: '[1] +eval(code)\n[2] +eval(more)' }],
  },
  wholePatch: false,
  sent: [{ id: '1' }, { id: '2' }] as EvalCase[],
  omitted: [],
} satisfies PrBatch

const ANSWER = JSON.stringify({
  findings: [
    { id: '1', verdict: 'confirmed', explanation: 'It runs user input.' },
    { id: '2', verdict: 'likely-harmless', explanation: 'A constant.' },
  ],
})

/** Claude Code's result for an answered call; `extra` replaces top-level keys. */
const result = (extra: Record<string, unknown> = {}) => ({
  is_error: false,
  subtype: 'success',
  result: ANSWER,
  stop_reason: 'end_turn',
  total_cost_usd: 0.0123,
  usage: {
    input_tokens: 10,
    output_tokens: 50,
    cache_creation_input_tokens: 200,
    cache_read_input_tokens: 300,
  },
  modelUsage: {
    'claude-haiku-5-5': { outputTokens: 5 },
    'claude-opus-5-5': { outputTokens: 50 },
  },
  ...extra,
})

interface Exit {
  stdout?: string
  stderr?: string
  code?: number | null
  signal?: string | null
}

/** A fake child that writes `exit`'s output and closes once its stdin ends. */
const fakeChild = ({ stdout = '', stderr = '', code = 0, signal = null }: Exit) => {
  const child = Object.assign(new EventEmitter(), {
    stdout: new EventEmitter(),
    stderr: new EventEmitter(),
    stdin: {
      end: vi.fn(() => {
        queueMicrotask(() => {
          if (stdout) child.stdout.emit('data', stdout)
          if (stderr) child.stderr.emit('data', stderr)
          child.emit('close', code, signal)
        })
      }),
    },
  })
  return child
}

const answerWith = (exit: Exit) => {
  const child = fakeChild(exit)
  spawn.mockReturnValueOnce(child)
  return child
}

const answerJson = (json: unknown) => answerWith({ stdout: JSON.stringify(json) })

beforeEach(() => {
  spawn.mockReset()
})

describe('assess', () => {
  describe('the call', () => {
    beforeEach(() => {
      vi.stubEnv('ANTHROPIC_API_KEY', 'key')
      vi.stubEnv('ANTHROPIC_AUTH_TOKEN', 'token')
      vi.stubEnv('ANTHROPIC_BASE_URL', 'https://example.invalid')
      vi.stubEnv('PART2_TEST_KEPT', 'kept')
    })
    afterEach(() => {
      vi.unstubAllEnvs()
    })

    it('runs claude with the fixed flags in the temp folder, without the key, token or server', async () => {
      answerJson(result())

      await assess(BATCH, 5)

      const [command, args, options] = spawn.mock.calls[0]
      expect(command).toBe('claude')
      expect(args).toEqual(CLAUDE_ARGS)
      expect(options.cwd).toBe(tmpdir())
      expect(options.env).not.toHaveProperty('ANTHROPIC_API_KEY')
      expect(options.env).not.toHaveProperty('ANTHROPIC_AUTH_TOKEN')
      expect(options.env).not.toHaveProperty('ANTHROPIC_BASE_URL')
      expect(options.env.PART2_TEST_KEPT).toBe('kept')
    })

    it("sends the system text and the PR's JSON on stdin as one message", async () => {
      const child = answerJson(result())

      await assess(BATCH, 15)

      expect(child.stdin.end).toHaveBeenCalledWith(messageFor(BATCH.request, 15))
    })
  })

  describe('an answer', () => {
    it("records each finding's verdict and explanation, and the call's usage and cost", async () => {
      answerJson(result())

      expect(await assess(BATCH, 5)).toEqual({
        usage: {
          call: 'https://github.com/o/r/pull/1',
          stopReason: 'end_turn',
          servedBy: 'claude-opus-5-5',
          inputTokens: 10,
          cacheCreationInputTokens: 200,
          cacheReadInputTokens: 300,
          outputTokens: 50,
          costUsd: 0.0123,
          durationMs: expect.any(Number),
        },
        answers: {
          1: { verdict: 'confirmed', explanation: 'It runs user input.' },
          2: { verdict: 'likely-harmless', explanation: 'A constant.' },
        },
      })
    })

    it('gives the model with the most output tokens as servedBy', async () => {
      answerJson(
        result({
          modelUsage: {
            'claude-opus-5-5': { outputTokens: 1 },
            'claude-sonnet-5-5': { outputTokens: 40 },
          },
        }),
      )

      expect((await assess(BATCH, 5)).usage.servedBy).toBe('claude-sonnet-5-5')
    })

    it('falls back to the requested model, zero cache tokens and no stop reason when absent', async () => {
      answerJson(
        result({
          modelUsage: undefined,
          stop_reason: null,
          usage: { input_tokens: 10, output_tokens: 50 },
        }),
      )

      const { usage } = await assess(BATCH, 5)

      expect(usage).toMatchObject({
        servedBy: MODEL,
        cacheCreationInputTokens: 0,
        cacheReadInputTokens: 0,
      })
      expect(usage).not.toHaveProperty('stopReason')
    })

    it('records a refusal for every finding by its stop reason, without parsing the text', async () => {
      answerJson(result({ stop_reason: 'refusal' }))

      const { usage, answers } = await assess(BATCH, 5)

      expect(usage).toMatchObject({ stopReason: 'refusal', costUsd: 0.0123 })
      expect(answers).toEqual({ 1: { verdict: 'refusal' }, 2: { verdict: 'refusal' } })
    })

    it('records text that is not JSON as invalid for every finding, keeping the text', async () => {
      answerJson(result({ result: 'I think it is fine' }))

      expect((await assess(BATCH, 5)).answers).toEqual({
        1: { verdict: 'invalid', explanation: 'I think it is fine' },
        2: { verdict: 'invalid', explanation: 'I think it is fine' },
      })
    })

    it('answers only the sent findings', async () => {
      answerJson(result())

      const { answers } = await assess({ ...BATCH, sent: [{ id: '2' }] as EvalCase[] }, 5)

      expect(Object.keys(answers)).toEqual(['2'])
    })
  })

  describe('a failed call', () => {
    it('throws on is_error, naming the subtype', async () => {
      answerJson(result({ is_error: true, subtype: 'error_max_turns', result: 'stopped' }))

      await expect(assess(BATCH, 5)).rejects.toThrow('claude -p: error_max_turns: stopped')
    })

    it('throws on a non-zero exit, with stderr', async () => {
      answerWith({ code: 1, stderr: 'not signed in' })

      await expect(assess(BATCH, 5)).rejects.toThrow('claude -p failed (exit 1): not signed in')
    })

    it('throws on a timeout, naming the signal', async () => {
      answerWith({ code: null, signal: 'SIGTERM' })

      await expect(assess(BATCH, 5)).rejects.toThrow('claude -p failed (SIGTERM)')
    })

    it('throws on output that is not JSON', async () => {
      answerWith({ stdout: 'Error: something broke' })

      await expect(assess(BATCH, 5)).rejects.toThrow(SyntaxError)
    })

    it('throws on JSON without the fields the run records', async () => {
      answerJson({ is_error: false, subtype: 'success' })

      await expect(assess(BATCH, 5)).rejects.toThrow()
    })

    it('throws when claude cannot be started', async () => {
      const child = fakeChild({})
      child.stdin.end = vi.fn(() => {
        queueMicrotask(() => child.emit('error', new Error('spawn claude ENOENT')))
      })
      spawn.mockReturnValueOnce(child)

      await expect(assess(BATCH, 5)).rejects.toThrow('ENOENT')
    })
  })
})
