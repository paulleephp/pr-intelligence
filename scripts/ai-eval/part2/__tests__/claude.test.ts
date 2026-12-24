/**
 * scripts/ai-eval/part2/claude.ts (S7.2-T13): one `claude -p` call per case. The child process is
 * faked, so no call is made: it answers with Claude Code's `--output-format json` result.
 */
import { EventEmitter } from 'node:events'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assess, CLAUDE_ARGS, messageFor } from '../claude'
import { MODEL } from '../constants'
import type { CaseInput } from '../types'

const spawn = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', () => ({ spawn }))

const INPUT: CaseInput = {
  title: 'Add login',
  area: 'code execution and HTML rendering',
  filename: 'src/a.ts',
  flagged: 'added, line 1 of the new file',
  snippet: '>+eval(code)',
}

/** Claude Code's result for an answered call; `extra` replaces top-level keys. */
const result = (extra: Record<string, unknown> = {}) => ({
  is_error: false,
  subtype: 'success',
  result: 'confirmed\nIt runs user input.',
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

      await assess(INPUT, 5)

      const [command, args, options] = spawn.mock.calls[0]
      expect(command).toBe('claude')
      expect(args).toEqual(CLAUDE_ARGS)
      expect(options.cwd).toBe(tmpdir())
      expect(options.env).not.toHaveProperty('ANTHROPIC_API_KEY')
      expect(options.env).not.toHaveProperty('ANTHROPIC_AUTH_TOKEN')
      expect(options.env).not.toHaveProperty('ANTHROPIC_BASE_URL')
      expect(options.env.PART2_TEST_KEPT).toBe('kept')
    })

    it('sends the system text and the case on stdin as one message', async () => {
      const child = answerJson(result())

      await assess(INPUT, 15)

      expect(child.stdin.end).toHaveBeenCalledWith(messageFor(INPUT, 15))
    })
  })

  describe('an answer', () => {
    it('records the verdict, explanation, usage and cost', async () => {
      answerJson(result())

      expect(await assess(INPUT, 5)).toEqual({
        verdict: 'confirmed',
        explanation: 'It runs user input.',
        stopReason: 'end_turn',
        servedBy: 'claude-opus-5-5',
        inputTokens: 10,
        cacheCreationInputTokens: 200,
        cacheReadInputTokens: 300,
        outputTokens: 50,
        costUsd: 0.0123,
        durationMs: expect.any(Number),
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

      expect((await assess(INPUT, 5)).servedBy).toBe('claude-sonnet-5-5')
    })

    it('falls back to the requested model, zero cache tokens and no stop reason when absent', async () => {
      answerJson(
        result({
          modelUsage: undefined,
          stop_reason: null,
          usage: { input_tokens: 10, output_tokens: 50 },
        }),
      )

      const output = await assess(INPUT, 5)

      expect(output).toMatchObject({
        servedBy: MODEL,
        cacheCreationInputTokens: 0,
        cacheReadInputTokens: 0,
      })
      expect(output).not.toHaveProperty('stopReason')
    })

    it('records a refusal by its stop reason, without parsing the text', async () => {
      answerJson(result({ stop_reason: 'refusal', result: 'confirmed' }))

      const output = await assess(INPUT, 5)

      expect(output).toMatchObject({ verdict: 'refusal', stopReason: 'refusal', costUsd: 0.0123 })
      expect(output).not.toHaveProperty('explanation')
    })

    it('records unreadable text as invalid, keeping the text as the explanation', async () => {
      answerJson(result({ result: 'I think it is fine' }))

      expect(await assess(INPUT, 5)).toMatchObject({
        verdict: 'invalid',
        explanation: 'I think it is fine',
      })
    })

    it('leaves the explanation out when the answer is the verdict alone', async () => {
      answerJson(result({ result: 'likely-harmless' }))

      const output = await assess(INPUT, 5)

      expect(output.verdict).toBe('likely-harmless')
      expect(output).not.toHaveProperty('explanation')
    })
  })

  describe('a failed call', () => {
    it('throws on is_error, naming the subtype', async () => {
      answerJson(result({ is_error: true, subtype: 'error_max_turns', result: 'stopped' }))

      await expect(assess(INPUT, 5)).rejects.toThrow('claude -p: error_max_turns: stopped')
    })

    it('throws on a non-zero exit, with stderr', async () => {
      answerWith({ code: 1, stderr: 'not signed in' })

      await expect(assess(INPUT, 5)).rejects.toThrow('claude -p failed (exit 1): not signed in')
    })

    it('throws on a timeout, naming the signal', async () => {
      answerWith({ code: null, signal: 'SIGTERM' })

      await expect(assess(INPUT, 5)).rejects.toThrow('claude -p failed (SIGTERM)')
    })

    it('throws on output that is not JSON', async () => {
      answerWith({ stdout: 'Error: something broke' })

      await expect(assess(INPUT, 5)).rejects.toThrow(SyntaxError)
    })

    it('throws on JSON without the fields the run records', async () => {
      answerJson({ is_error: false, subtype: 'success' })

      await expect(assess(INPUT, 5)).rejects.toThrow()
    })

    it('throws when claude cannot be started', async () => {
      const child = fakeChild({})
      child.stdin.end = vi.fn(() => {
        queueMicrotask(() => child.emit('error', new Error('spawn claude ENOENT')))
      })
      spawn.mockReturnValueOnce(child)

      await expect(assess(INPUT, 5)).rejects.toThrow('ENOENT')
    })
  })
})
