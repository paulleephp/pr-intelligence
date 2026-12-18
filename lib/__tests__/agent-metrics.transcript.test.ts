/**
 * lib/agent-metrics/transcript.ts: parseTranscriptLine (E2, #182). Keeps usage, timestamps and IDs
 * only; prompt text and tool content never reach the result.
 */
import { describe, expect, it } from 'vitest'
import { parseTranscriptLine } from '../agent-metrics/transcript'
import { T0 } from './agent-metrics-fixtures'

const SECRET = 'PROMPT-TEXT-sk-live-do-not-leak'

const ASSISTANT_LINE = {
  type: 'assistant',
  timestamp: '2026-12-18T10:00:00.000Z',
  gitBranch: 'sprint-7-t9',
  requestId: 'req_abc',
  effort: 'high',
  cwd: '/Users/someone/repos/project',
  message: {
    id: 'msg_123',
    model: 'claude-opus-5-5',
    role: 'assistant',
    content: [{ type: 'text', text: SECRET }],
    usage: {
      input_tokens: 10,
      output_tokens: 200,
      cache_read_input_tokens: 3000,
      cache_creation_input_tokens: 400,
      output_tokens_details: { thinking_tokens: 50 },
    },
  },
}

const parse = (value: unknown) => parseTranscriptLine(JSON.stringify(value))

describe('parseTranscriptLine', () => {
  it('keeps only the type, time, IDs, model and tokens', () => {
    expect(parse(ASSISTANT_LINE)).toEqual({
      type: 'assistant',
      timestamp: T0,
      agentName: undefined,
      gitBranch: 'sprint-7-t9',
      requestId: 'req_abc',
      model: 'claude-opus-5-5',
      effort: 'high',
      tokens: {
        input: 10,
        output: 200,
        cacheRead: 3000,
        cacheWrite: 400,
        thinking: 50,
      },
    })
  })

  it('never carries prompt text, tool content or other fields into the result', () => {
    const user = {
      type: 'user',
      timestamp: '2026-12-18T10:00:00.000Z',
      message: { role: 'user', content: [{ type: 'tool_result', content: SECRET }] },
      toolUseResult: { stdout: SECRET },
    }

    for (const line of [ASSISTANT_LINE, user]) {
      const result = JSON.stringify(parse(line))
      expect(result).not.toContain(SECRET)
      expect(result).not.toContain('/Users/someone')
    }
  })

  it('reads effort from the top level only, and drops a non-string one', () => {
    const inMessage = { ...ASSISTANT_LINE, effort: undefined, message: { effort: 'low' } }

    expect(parse(inMessage)?.effort).toBeUndefined()
    expect(parse({ ...ASSISTANT_LINE, effort: 3 })?.effort).toBeUndefined()
  })

  it('falls back to message.id when there is no requestId', () => {
    const { requestId: _, ...line } = ASSISTANT_LINE

    expect(parse(line)?.requestId).toBe('msg_123')
  })

  it('reads the agent name from an agent-name record', () => {
    expect(parse({ type: 'agent-name', agentName: 'kimchi' })).toMatchObject({
      type: 'agent-name',
      agentName: 'kimchi',
      timestamp: null,
    })
  })

  it('leaves tokens out when there is no usage', () => {
    const line = { ...ASSISTANT_LINE, message: { id: 'msg_1', content: SECRET } }

    expect(parse(line)?.tokens).toBeUndefined()
  })

  it('counts missing or non-number usage fields as 0', () => {
    const line = {
      ...ASSISTANT_LINE,
      message: { usage: { output_tokens: 7, input_tokens: '12' } },
    }

    expect(parse(line)?.tokens).toEqual({
      input: 0,
      output: 7,
      cacheRead: 0,
      cacheWrite: 0,
      thinking: 0,
    })
  })

  it.each<[string, unknown]>([
    ['missing', undefined],
    ['not a date', 'yesterday'],
    ['a number', 1766052000000],
  ])('gives a null timestamp when it is %s', (_, timestamp) => {
    expect(parse({ type: 'user', timestamp })?.timestamp).toBeNull()
  })

  it("gives '' for a missing type and drops non-string IDs", () => {
    expect(parse({ requestId: 42, gitBranch: null })).toMatchObject({
      type: '',
      requestId: undefined,
      gitBranch: undefined,
    })
  })

  it.each(['', 'not json', '{"type":'])('returns null for a line that is not JSON: %j', (line) => {
    expect(parseTranscriptLine(line)).toBeNull()
  })

  it.each(['null', '42', '"text"'])(
    'reads JSON that is not an object (%s) as an empty record',
    (line) => {
      expect(parseTranscriptLine(line)).toMatchObject({ type: '', timestamp: null })
    },
  )
})
