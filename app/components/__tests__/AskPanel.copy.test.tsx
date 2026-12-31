/**
 * "Ask Claude" (S7-T4, D18, D25; S8-C17): "Copy for Claude" and "Download prompt" below the
 * button, which copy or save the prompt without opening Claude. The dialog and the link: AskPanel.dialog.test.tsx.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAskClaudePrompt } from '@/app/components/_lib/api'
import { COPIED_MS } from '@/app/components/_lib/use-llm-prompt'
import { AskPanel } from '@/app/components/llm/AskPanel'
import {
  getErrorAnswer,
  getPromptAnswer,
  PROMPT,
  stubClipboard,
  stubDialog,
} from './ask-panel-setup'
import { getReadyReport } from './llm-fixtures'

vi.mock('@/app/components/_lib/api', () => ({ fetchAskClaudePrompt: vi.fn() }))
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

/** A prompt with headings and line breaks, which a JSON wrapper would have shown as \n. */
const MULTI_LINE_PROMPT = `# Findings\n\n- R06 in src/hash.ts: "md5("\n- R09 in src/nav.ts\n`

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

  it('says the browser blocked the clipboard, and points to Download prompt', async () => {
    stubClipboard({ refuse: true })
    renderPanel()
    fireEvent.click(getCopyButton())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(`Couldn't copy the prompt`)
    expect(alert).toHaveTextContent('Use Download prompt below')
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

describe('AskPanel - Download prompt', () => {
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

  const getDownloadButton = () => screen.getByRole('button', { name: 'Download prompt' })

  it('saves the prompt from the route as prrev-<owner>-<repo>-<number>.md', async () => {
    const { blobs, click } = stubDownload()
    renderPanel()
    fireEvent.click(getDownloadButton())

    await waitFor(() => expect(click).toHaveBeenCalledTimes(1))
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toBe('prrev-owner-repo-123.md')
    expect(link.href).toBe('blob:prompt')
    expect(blobs[0].type).toBe('text/markdown;charset=utf-8')
    // The text alone: no JSON wrapper with the prompt version or the PR link.
    expect(await blobs[0].text()).toBe(PROMPT)
  })

  it('saves the same text Copy for Claude copies, line breaks and all', async () => {
    fetchPrompt.mockResolvedValue(getPromptAnswer(MULTI_LINE_PROMPT))
    const { written } = stubClipboard()
    const { blobs, click } = stubDownload()
    renderPanel()
    fireEvent.click(getCopyButton())
    await waitFor(() => expect(written).toHaveLength(1))
    fireEvent.click(getDownloadButton())
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1))

    const downloaded = await blobs[0].text()
    expect(downloaded).toBe(MULTI_LINE_PROMPT)
    expect(downloaded).toBe(written[0])
  })

  it('saves nothing and says why when the fetch fails', async () => {
    const { click } = stubDownload()
    fetchPrompt.mockResolvedValue(getErrorAnswer('Too many requests.'))
    renderPanel()
    fireEvent.click(getDownloadButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests.')
    expect(click).not.toHaveBeenCalled()
  })
})
