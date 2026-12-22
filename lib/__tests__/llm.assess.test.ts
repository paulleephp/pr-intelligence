/**
 * assess (lib/llm/claude.ts, S7-T2): the request it sends, a valid answer becoming typed verdicts
 * with token usage, the single retry after invalid output, and the key never reaching a log.
 * Only fetch is stubbed; the real SDK builds and reads the requests.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assess } from '@/lib/llm/claude'
import { PROMPT_VERSION } from '@/lib/llm/prompt'
import {
  API_KEY,
  answer,
  apiError,
  firstRequestHeaders,
  IDS,
  loggedText,
  message,
  PAYLOAD,
  requestBodies,
  spyOnConsole,
  stubFetch,
  verdictsFor,
} from './fixtures/llm'

const run = () => assess({ payload: PAYLOAD, apiKey: API_KEY })

let consoleSpies: ReturnType<typeof spyOnConsole>

beforeEach(() => {
  consoleSpies = spyOnConsole()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('the request', () => {
  it('goes only to Anthropic, with the visitor key and the browser opt-in header', async () => {
    const fetchMock = stubFetch(message())

    await run()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/^https:\/\/api\.anthropic\.com\/v1\//)
    const headers = firstRequestHeaders(fetchMock)
    expect(Object.values(headers).join(' ')).toContain(API_KEY)
    expect(headers['anthropic-dangerous-direct-browser-access']).toBe('true')
    expect(headers['anthropic-beta']).toContain('server-side-fallback-2026-07-01')
  })

  it('asks claude-opus-5-5 at high effort for the verdict schema, with the default fallbacks', async () => {
    const fetchMock = stubFetch(message())

    await run()

    const [body] = requestBodies(fetchMock)
    expect(body).toMatchObject({
      model: 'claude-opus-5-5',
      fallbacks: 'default',
      output_config: { effort: 'high', format: { type: 'json_schema' } },
    })
    expect(body).not.toHaveProperty('thinking')
    expect(body.system).toContain('unclear')
    expect(body.messages).toHaveLength(1)
    for (const id of IDS) expect(body.messages[0].content).toContain(id)
  })
})

describe('a valid answer', () => {
  it('gives typed verdicts, token usage, the model and the prompt version', async () => {
    stubFetch(message())

    expect(await run()).toEqual({
      ok: true,
      verdicts: verdictsFor(),
      usage: { inputTokens: 1200, outputTokens: 300 },
      model: 'claude-opus-5-5',
      promptVersion: PROMPT_VERSION,
    })
  })

  it('returns the model that answered when a fallback ran, with both attempts in the usage', async () => {
    stubFetch(
      message({
        model: 'claude-opus-4-8',
        usage: {
          input_tokens: 900,
          output_tokens: 250,
          iterations: [
            { type: 'message', input_tokens: 1000, output_tokens: 10 },
            { type: 'fallback_message', input_tokens: 900, output_tokens: 250 },
          ],
        },
      }),
    )

    expect(await run()).toMatchObject({
      ok: true,
      model: 'claude-opus-4-8',
      usage: { inputTokens: 1900, outputTokens: 260 },
    })
  })

  it('lowercases a verdict sent in other capitals', async () => {
    stubFetch(message({ text: answer(verdictsFor(IDS, 'Likely-Harmless')) }))

    const result = await run()

    expect(result.ok && result.verdicts.map((v) => v.verdict)).toEqual([
      'likely-harmless',
      'likely-harmless',
    ])
  })
})

describe('the retry after invalid output', () => {
  const BAD = message({ text: 'not json', usage: { input_tokens: 1000, output_tokens: 50 } })

  it('retries once with the issue, then uses the second answer and adds up the usage', async () => {
    const fetchMock = stubFetch(BAD, message())

    const result = await run()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(result).toMatchObject({ ok: true, usage: { inputTokens: 2200, outputTokens: 350 } })
    const [first, second] = requestBodies(fetchMock)
    expect(first.messages[0].content).not.toContain('previous answer')
    expect(second.messages[0].content).toContain('previous answer')
    expect(second.messages[0].content).toContain(first.messages[0].content)
  })

  it('gives invalid-output after exactly two requests when both answers are invalid', async () => {
    const fetchMock = stubFetch(BAD)

    expect(await run()).toEqual({ ok: false, error: 'invalid-output' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('names the missing finding in the retry', async () => {
    const fetchMock = stubFetch(message({ text: answer(verdictsFor([IDS[0] ?? ''])) }), message())

    await run()

    expect(requestBodies(fetchMock)[1].messages[0].content).toContain(`no verdict for ${IDS[1]}`)
  })

  it('does not retry a refusal', async () => {
    const fetchMock = stubFetch(message({ stop_reason: 'refusal', text: null }))

    expect(await run()).toEqual({ ok: false, error: 'refused' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not retry an API error after invalid output: the error is the result', async () => {
    const fetchMock = stubFetch(BAD, apiError(529, 'overloaded_error'))

    expect(await run()).toEqual({ ok: false, error: 'provider-error' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('logging', () => {
  // The error bodies in the fixture carry the key in their message, so logging the error itself
  // would show up here.
  it.each([
    ['a valid answer', () => [message()]],
    ['invalid output twice', () => [message({ text: 'not json' })]],
    ['a refusal', () => [message({ stop_reason: 'refusal', text: null })]],
    ['a 401', () => [apiError(401, 'authentication_error')]],
    ['a spend limit', () => [apiError(429, 'rate_limit_error', 'enforced_spend_limit_reached')]],
    ['a 500', () => [apiError(500, 'api_error')]],
  ])('never logs the key or the payload after %s', async (_, responses) => {
    stubFetch(...responses())

    await run()

    const logged = loggedText(consoleSpies)
    expect(logged).not.toContain(API_KEY)
    for (const finding of PAYLOAD.findings) expect(logged).not.toContain(finding.snippet)
  })

  it('never logs the key after a connection failure', async () => {
    vi.useFakeTimers()
    stubFetch(new TypeError(`Failed to fetch with ${API_KEY}`))

    const result = run()
    await vi.runAllTimersAsync()
    await result

    expect(loggedText(consoleSpies)).not.toContain(API_KEY)
  })
})
