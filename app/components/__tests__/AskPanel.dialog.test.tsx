/**
 * "Ask Claude" (S7-T4, D33): the confirmation dialog and the Claude link. Only "Open Claude"
 * copies the prompt and opens Claude. Copy for Claude and Download JSON: AskPanel.copy.test.tsx.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAskClaudePrompt } from '@/lib/api'
import { AskPanel } from '../ask-claude/AskPanel'
import { readyReport } from './ask-claude-fixtures'
import {
  blockNavigation,
  deferred,
  errorAnswer,
  PROMPT,
  promptAnswer,
  promptOf,
  stubClipboard,
  stubDialog,
} from './ask-panel-setup'

vi.mock('@/lib/api', () => ({ fetchAskClaudePrompt: vi.fn() }))
const fetchPrompt = vi.mocked(fetchAskClaudePrompt)

const PR_URL = 'https://github.com/owner/repo/pull/123'

let unblock: () => void
beforeEach(() => {
  unblock = blockNavigation()
  fetchPrompt.mockResolvedValue(promptAnswer())
})
afterEach(() => {
  unblock()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchPrompt.mockReset()
})

const renderPanel = (longPrompt = false) =>
  render(<AskPanel report={readyReport()} sentCount={1} longPrompt={longPrompt} />)

const dialog = () => screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement
const openClaude = () => within(dialog()).findByRole('link', { name: /Open Claude/ })
const askClaude = () => fireEvent.click(screen.getByRole('button', { name: 'Ask Claude' }))

describe('AskPanel - the dialog', () => {
  it('opens as a modal with focus on Cancel, and fetches the prompt once', async () => {
    const { showModal } = stubDialog()
    renderPanel()
    askClaude()

    expect(showModal).toHaveBeenCalledTimes(1)
    expect(dialog()).toHaveAttribute('open')
    expect(within(dialog()).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(within(dialog()).getByText('Ask Claude about this PR?')).toBeInTheDocument()
    expect(fetchPrompt).toHaveBeenCalledWith(PR_URL, { signal: expect.any(AbortSignal) })
    await openClaude()

    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    askClaude()
    expect(fetchPrompt).toHaveBeenCalledTimes(1)
  })

  it('waits for the prompt before offering Open Claude', async () => {
    stubDialog()
    const answer = deferred<ReturnType<typeof promptAnswer>>()
    fetchPrompt.mockReturnValue(answer.promise)
    renderPanel()
    askClaude()

    expect(within(dialog()).getByRole('button', { name: 'Getting the prompt…' })).toBeDisabled()
    await act(async () => answer.resolve(promptAnswer()))
    expect(await openClaude()).toBeInTheDocument()
  })

  it('closes on a click on the backdrop, not on one inside the box', async () => {
    stubDialog()
    renderPanel()
    askClaude()
    await openClaude()

    fireEvent.click(within(dialog()).getByText('Ask Claude about this PR?'))
    expect(dialog()).toHaveAttribute('open')
    fireEvent.click(dialog())
    expect(dialog()).not.toHaveAttribute('open')
  })

  it('shows a fetch error as an alert, with no Open Claude, and tries again next time', async () => {
    stubDialog()
    fetchPrompt.mockResolvedValueOnce(errorAnswer('Too many requests.'))
    renderPanel()
    askClaude()

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('Too many requests.')
    expect(within(dialog()).queryByRole('link')).toBeNull()
    expect(within(dialog()).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()

    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    askClaude()
    expect(await openClaude()).toBeInTheDocument()
    expect(fetchPrompt).toHaveBeenCalledTimes(2)
  })

  it('says "Please try again" when the error has no message', async () => {
    stubDialog()
    fetchPrompt.mockResolvedValueOnce(errorAnswer(null))
    renderPanel()
    askClaude()

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      "Couldn't get the prompt. Please try again.",
    )
  })
})

describe('AskPanel - only Open Claude copies and opens', () => {
  it('copies nothing on Ask Claude, Cancel, a backdrop click or Esc', async () => {
    stubDialog()
    const { writeText, write } = stubClipboard()
    renderPanel()

    askClaude()
    await openClaude()
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    askClaude()
    fireEvent.click(dialog())
    askClaude()
    dialog().close() // Esc closes a modal dialog and fires `close`

    expect(dialog()).not.toHaveAttribute('open')
    expect(writeText).not.toHaveBeenCalled()
    expect(write).not.toHaveBeenCalled()
  })

  it('opens Claude in a new tab with the prompt in the link, and copies it', async () => {
    stubDialog()
    const { written } = stubClipboard()
    renderPanel()
    askClaude()
    const link = await openClaude()

    expect(link).toHaveAttribute('href', `https://claude.ai/new?q=${encodeURIComponent(PROMPT)}`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveTextContent('(opens in a new tab)')

    fireEvent.click(link)
    await waitFor(() => expect(written).toEqual([PROMPT]))
    expect(dialog()).not.toHaveAttribute('open')
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(
      /^Copied, and Claude is opening with the prompt ready\./,
    )
  })

  it("doesn't say Copied when a short prompt's copy fails: the link still carries it", async () => {
    stubDialog()
    stubClipboard({ refuse: true })
    renderPanel()
    askClaude()
    fireEvent.click(await openClaude())

    await waitFor(() =>
      expect(screen.getAllByRole('status')[0]).toHaveTextContent(
        'Claude is opening with the prompt ready. Check it there and press send.',
      ),
    )
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('AskPanel - a prompt too long for the link', () => {
  const LONG = promptOf(14_001)

  // The preview said short; the prompt the route built is long (the PR changed in between).
  it('follows the fetched prompt: an empty chat, and the paste wording', async () => {
    stubDialog()
    fetchPrompt.mockResolvedValue(promptAnswer(LONG))
    renderPanel(false)
    expect(screen.queryByText('This prompt is too long to fill in for you.')).toBeNull()
    askClaude()

    expect(await openClaude()).toHaveAttribute('href', 'https://claude.ai/new')
    expect(within(dialog()).getByText(/open Claude with an empty message/)).toBeInTheDocument()
    expect(screen.getByText('This prompt is too long to fill in for you.')).toBeInTheDocument()
  })

  it('keeps the prompt in the link at exactly 14,000 characters', async () => {
    stubDialog()
    fetchPrompt.mockResolvedValue(promptAnswer(promptOf(14_000)))
    renderPanel(true)
    askClaude()

    expect((await openClaude()).getAttribute('href')).toMatch(/^https:\/\/claude\.ai\/new\?q=x%20/)
    expect(screen.queryByText('This prompt is too long to fill in for you.')).toBeNull()
  })

  it('says to paste once copied', async () => {
    stubDialog()
    const { written } = stubClipboard()
    fetchPrompt.mockResolvedValue(promptAnswer(LONG))
    renderPanel(true)
    askClaude()
    fireEvent.click(await openClaude())

    await waitFor(() => expect(written).toEqual([LONG]))
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(
      /^Copied\. Claude is opening with an empty message: paste the prompt/,
    )
  })

  it("says it couldn't copy when the clipboard refuses", async () => {
    stubDialog()
    stubClipboard({ refuse: true })
    fetchPrompt.mockResolvedValue(promptAnswer(LONG))
    renderPanel(true)
    askClaude()
    fireEvent.click(await openClaude())

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't copy the prompt")
    expect(screen.getAllByRole('status')[0]).toBeEmptyDOMElement()
  })
})
