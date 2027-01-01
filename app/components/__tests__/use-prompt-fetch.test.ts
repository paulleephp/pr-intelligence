/**
 * usePromptFetch (S8-C29): the "Ask Claude" prompt is fetched once and kept, a failed fetch is
 * tried again on the next call, and the fetch is aborted when the panel leaves the page.
 * The dialog and buttons that use it: AskPanel.dialog.test.tsx and AskPanel.copy.test.tsx.
 */
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchAskClaudePrompt } from '@/app/components/_lib/api'
import { usePromptFetch } from '@/app/components/_lib/use-prompt-fetch'
import type { AskClaudePromptResult } from '@/types/ui/api'
import { deferred, getErrorAnswer, getPromptAnswer, PROMPT } from './ask-panel-setup'

vi.mock('@/app/components/_lib/api', () => ({ fetchAskClaudePrompt: vi.fn() }))
const fetchPrompt = vi.mocked(fetchAskClaudePrompt)

const PR_URL = 'https://github.com/owner/repo/pull/123'

const renderPromptFetch = () => renderHook(() => usePromptFetch(PR_URL))

const getSignal = () => {
  const options = fetchPrompt.mock.calls[0][1]

  return options?.signal as AbortSignal
}

afterEach(() => {
  fetchPrompt.mockReset()
})

describe('usePromptFetch', () => {
  it('starts idle, with no fetch until loadPrompt is called', () => {
    const { result } = renderPromptFetch()

    expect(result.current.prompt).toEqual({ kind: 'idle' })
    expect(fetchPrompt).not.toHaveBeenCalled()
  })

  it('is loading while the fetch runs, then keeps the prompt', async () => {
    const answer = deferred<AskClaudePromptResult>()
    fetchPrompt.mockReturnValue(answer.promise)
    const { result } = renderPromptFetch()

    act(() => {
      result.current.loadPrompt()
    })
    expect(result.current.prompt).toEqual({ kind: 'loading' })

    await act(async () => answer.resolve(getPromptAnswer()))
    expect(result.current.prompt).toEqual({ kind: 'ready', prompt: PROMPT })
  })

  it('fetches once: a call during the fetch and one after it share the first answer', async () => {
    fetchPrompt.mockResolvedValue(getPromptAnswer())
    const { result } = renderPromptFetch()

    const loaded = await act(() => {
      const first = result.current.loadPrompt()
      const second = result.current.loadPrompt()
      expect(second).toBe(first)

      return first
    })
    const later = await act(() => result.current.loadPrompt())

    expect(loaded).toEqual({ kind: 'ready', prompt: PROMPT })
    expect(later).toBe(loaded)
    expect(fetchPrompt).toHaveBeenCalledTimes(1)
  })

  it('tries again on the next call after a failed fetch', async () => {
    fetchPrompt.mockResolvedValueOnce(getErrorAnswer()).mockResolvedValueOnce(getPromptAnswer())
    const { result } = renderPromptFetch()

    await act(() => result.current.loadPrompt())
    expect(result.current.prompt).toEqual({ kind: 'error', message: 'Too many requests.' })

    await act(() => result.current.loadPrompt())
    expect(result.current.prompt).toEqual({ kind: 'ready', prompt: PROMPT })
    expect(fetchPrompt).toHaveBeenCalledTimes(2)
  })

  it(`says "Please try again" when the error has no message`, async () => {
    fetchPrompt.mockResolvedValue(getErrorAnswer(null))
    const { result } = renderPromptFetch()

    await act(() => result.current.loadPrompt())

    expect(result.current.prompt).toEqual({
      kind: 'error',
      message: `Couldn't get the prompt. Please try again.`,
    })
  })

  it('aborts the fetch when the panel leaves the page', () => {
    fetchPrompt.mockReturnValue(deferred<AskClaudePromptResult>().promise)
    const { result, unmount } = renderPromptFetch()

    act(() => {
      result.current.loadPrompt()
    })
    expect(fetchPrompt).toHaveBeenCalledWith(PR_URL, { signal: expect.any(AbortSignal) })
    expect(getSignal().aborted).toBe(false)

    unmount()
    expect(getSignal().aborted).toBe(true)
  })
})
