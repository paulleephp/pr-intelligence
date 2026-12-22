/**
 * assess (lib/llm/claude.ts, S7-T2) when the SDK chunk can't be loaded (offline, or a deploy
 * replaced the chunk): `network`, no request, and a log with the kind only. Its own file because
 * it mocks the SDK module.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { API_KEY, loggedText, PAYLOAD, spyOnConsole, stubFetch } from './fixtures/llm'

vi.mock('@anthropic-ai/sdk', () => {
  throw new Error(`Failed to fetch dynamically imported module (key ${API_KEY})`)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('returns network without a request and logs only the kind', async () => {
  const spies = spyOnConsole()
  const fetchMock = stubFetch(new Error('fetch must not be called'))
  const { assess } = await import('@/lib/llm/claude')

  expect(await assess({ payload: PAYLOAD, apiKey: API_KEY })).toEqual({
    ok: false,
    error: 'network',
  })
  expect(fetchMock).not.toHaveBeenCalled()
  expect(vi.mocked(console.error).mock.calls).toEqual([
    ['Claude client failed to load:', { kind: 'network' }],
  ])
  expect(loggedText(spies)).not.toContain(API_KEY)
})
