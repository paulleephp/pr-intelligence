/**
 * "Ask Claude" (S7-T4, D18, D25): "Copy for Claude" and "Download JSON" below the button, which
 * copy or save the prompt without opening Claude. The dialog and the link: AskPanel.dialog.test.tsx.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COPIED_MS } from '@/app/components/_lib/use-llm-prompt'
import { AskPanel } from '@/app/components/llm/AskPanel'
import { fetchAskClaudePrompt } from '@/lib/api'
import {
  getErrorAnswer,
  getPromptAnswer,
  PROMPT,
  stubClipboard,
  stubDialog,
} from './ask-panel-setup'
import { getReadyReport } from './llm-fixtures'

vi.mock('@/lib/api', () => ({ fetchAskClaudePrompt: vi.fn() }))
const fetchPrompt = vi.mocked(fetchAskClaudePrompt)

beforeEach(() => {
  stubDialog()
  fetchPrompt.mockResolvedValue(getPromptAnswer())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchPrompt.mockReset()
})

const renderPanel = () =>
  render(<AskPanel report={getReadyReport()} contents="1 finding" longPrompt={false} />)

const getCopyButton = () => screen.getByRole('button', { name: /^(Copy for Claude|Copied)$/ })
/** The live region under the copy buttons. */
const getCopyStatus = () => screen.getAllByRole('status')[1]

describe('AskPanel - Copy for Claude', () => {
  it.each([
    ['writeText', false],
    ['a ClipboardItem (Safari)', true],
  ])('copies the prompt through %s, without the dialog', async (_, items) => {
    const { written } = stubClipboard({ items })
    renderPanel()
    fireEvent.click(getCopyButton())

    await waitFor(() => expect(written).toEqual([PROMPT]))
    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open')
  })

  it(`says Copied for ${COPIED_MS / 1000} s, then goes back`, async () => {
    vi.useFakeTimers()
    stubClipboard()
    renderPanel()
    fireEvent.click(getCopyButton())
    // The clock stands still: only the fetch and the copy settle.
    await act(() => vi.advanceTimersByTimeAsync(0))

    expect(getCopyButton()).toHaveTextContent('Copied')
    expect(getCopyStatus()).toHaveTextContent('Copied. Paste it into a new chat with Claude.')

    act(() => vi.advanceTimersByTime(COPIED_MS - 1))
    expect(getCopyButton()).toHaveTextContent('Copied')
    act(() => vi.advanceTimersByTime(1))
    expect(getCopyButton()).toHaveTextContent('Copy for Claude')
    expect(getCopyStatus()).toBeEmptyDOMElement()
  })

  it('says the browser blocked the clipboard, and points to Download JSON', async () => {
    stubClipboard({ refuse: true })
    renderPanel()
    fireEvent.click(getCopyButton())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(`Couldn't copy the prompt`)
    expect(alert).toHaveTextContent('Use Download JSON below')
    expect(getCopyButton()).toHaveTextContent('Copy for Claude')
  })

  it(`says it couldn't get the prompt when the fetch fails`, async () => {
    stubClipboard()
    fetchPrompt.mockResolvedValue(getErrorAnswer('Too many requests.'))
    renderPanel()
    fireEvent.click(getCopyButton())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(`Couldn't get the prompt`)
    expect(alert).toHaveTextContent('Too many requests.')
  })

  it('fetches the prompt once for the dialog and the copy', async () => {
    const { written } = stubClipboard()
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Ask Claude' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel', hidden: true }))
    fireEvent.click(getCopyButton())

    await waitFor(() => expect(written).toEqual([PROMPT]))
    expect(fetchPrompt).toHaveBeenCalledTimes(1)
  })
})

describe('AskPanel - Download JSON', () => {
  const stubDownload = () => {
    const blobs: Blob[] = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      blobs.push(blob as Blob)
      return 'blob:prompt'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    return { blobs, click }
  }

  it('saves the prompt, its version and the PR as prrev-<owner>-<repo>-<number>.json', async () => {
    const { blobs, click } = stubDownload()
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }))

    await waitFor(() => expect(click).toHaveBeenCalledTimes(1))
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toBe('prrev-owner-repo-123.json')
    expect(link.href).toBe('blob:prompt')
    expect(blobs[0].type).toBe('application/json')
    expect(JSON.parse(await blobs[0].text())).toEqual({
      promptVersion: '7',
      pr: { url: 'https://github.com/owner/repo/pull/123' },
      prompt: PROMPT,
    })
  })

  it('saves nothing and says why when the fetch fails', async () => {
    const { click } = stubDownload()
    fetchPrompt.mockResolvedValue(getErrorAnswer('Too many requests.'))
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests.')
    expect(click).not.toHaveBeenCalled()
  })
})
