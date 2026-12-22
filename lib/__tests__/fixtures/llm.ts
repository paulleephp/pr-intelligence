/**
 * Payloads, Messages API responses and a fetch stub for the Claude client tests (S7-T2,
 * lib/llm/). The real SDK runs; only `fetch` is replaced, so its error classes, headers and
 * request body are the ones the browser would get.
 */
import { vi } from 'vitest'
import type { AssessmentPayload } from '@/lib/types/llm/payload'

/** Distinctive enough that a log call carrying it can't match by accident. */
export const API_KEY = 'sk-ant-api03-test-KEY-4f9c2e1a7b'

export const PAYLOAD: AssessmentPayload = {
  findings: [
    {
      id: 'R016:src/a.ts:3',
      ruleId: 'R016',
      condition: 'eval( or new Function( is added',
      filename: 'src/a.ts',
      line: 3,
      snippet: ' const x = 1\n+eval(input)',
    },
    {
      id: 'R002:src/auth.ts',
      ruleId: 'R002',
      condition: 'an auth check is removed',
      filename: 'src/auth.ts',
      snippet: '-if (!user.isAdmin) return',
    },
  ],
}

export const IDS = PAYLOAD.findings.map((finding) => finding.id)

/** A verdict for each finding in PAYLOAD. */
export const verdictsFor = (ids: string[] = IDS, verdict = 'confirmed') =>
  ids.map((id) => ({ id, verdict, explanation: `Line ${id} shows the risk.` }))

export const answer = (verdicts: unknown = verdictsFor()) => JSON.stringify({ verdicts })

interface MessageOverrides {
  text?: string | null
  stop_reason?: string
  model?: string
  usage?: object
}

/** A Messages API response body with one text block (none when `text` is null). */
export const message = ({
  text = answer(),
  stop_reason = 'end_turn',
  model = 'claude-opus-5-5',
  usage = { input_tokens: 1200, output_tokens: 300 },
}: MessageOverrides = {}) => ({
  id: 'msg_test',
  type: 'message',
  role: 'assistant',
  model,
  content: text === null ? [] : [{ type: 'text', text }],
  stop_reason,
  stop_sequence: null,
  usage,
})

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    // x-should-retry: false stops the SDK's own retries, so each response is one request.
    headers: { 'content-type': 'application/json', 'x-should-retry': 'false' },
  })

/** An API error body as Anthropic sends it, with an optional `details.error_code`. */
export const apiError = (status: number, type: string, errorCode?: string) =>
  json(status, {
    type: 'error',
    error: {
      type,
      message: `${type} for ${API_KEY}`,
      ...(errorCode ? { details: { error_code: errorCode } } : {}),
    },
  })

/** Stubs fetch to answer each request with the next response; the last one repeats. */
export const stubFetch = (...responses: (object | Response | Error)[]) => {
  let call = 0
  const fetchMock = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const next = responses[Math.min(call++, responses.length - 1)]
    if (next instanceof Error) throw next
    return next instanceof Response ? next.clone() : json(200, next)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

type FetchMock = ReturnType<typeof stubFetch>

/** The JSON body of each request the SDK sent. */
export const requestBodies = (fetchMock: FetchMock) =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)))

/** The headers of the first request, as a plain object with lower-case names. */
export const firstRequestHeaders = (fetchMock: FetchMock) =>
  Object.fromEntries(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).entries())

/** Spies on every console method, so a test can check nothing logged carries a value. */
export const spyOnConsole = () =>
  (['log', 'info', 'warn', 'error', 'debug', 'trace'] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation(() => {}),
  )

/** Every argument passed to any spied console method, serialized (errors with their fields). */
export const loggedText = (spies: ReturnType<typeof spyOnConsole>) =>
  spies
    .flatMap((spy) => spy.mock.calls.flat())
    .map((arg) =>
      arg instanceof Error
        ? `${arg.stack} ${JSON.stringify(arg, Object.getOwnPropertyNames(arg))}`
        : typeof arg === 'string'
          ? arg
          : JSON.stringify(arg),
    )
    .join('\n')
