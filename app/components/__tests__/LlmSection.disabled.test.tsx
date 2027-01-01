/**
 * The disabled "Ask Claude" panel (S8-C31): where nothing can be sent, Tab still reaches its three
 * buttons, and pressing one opens no dialog, fetches no prompt, copies nothing and downloads
 * nothing. The ready state's buttons are unchanged. What each state says: LlmSection.test.tsx.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAskClaudePrompt } from '@/app/components/_lib/api'
import { LlmSection } from '@/app/components/llm/LlmSection'
import type { PRReport } from '@/types/ui/report'
import { getPromptAnswer, stubClipboard, stubDialog } from './ask-panel-setup'
import { DISABLED_BUTTONS } from './disabled-panel'
import {
  getAllDeterministicReport,
  getGeneralReviewReport,
  getHeldBackReport,
  getNoFindingsReport,
  getPrivateReport,
  getReadyReport,
  getTooLargeReport,
  overridePreview,
} from './llm-fixtures'

vi.mock('@/app/components/_lib/api', () => ({ fetchAskClaudePrompt: vi.fn() }))
const fetchPrompt = vi.mocked(fetchAskClaudePrompt)

const getGeneralTooLargeReport = (): PRReport =>
  overridePreview(getGeneralReviewReport(), { available: false, reason: 'too-large' })

const DISABLED_STATES: [string, () => PRReport][] = [
  ['a private repository', getPrivateReport],
  ['no findings', getNoFindingsReport],
  ['all findings deterministic', getAllDeterministicReport],
  ['every finding held back', getHeldBackReport],
  ['a findings prompt over the limit', () => getTooLargeReport(58_400)],
  ['a general review that is too large', getGeneralTooLargeReport],
]

// What pressing a button could set off, each watched.
const watchActions = () => {
  const { showModal } = stubDialog()
  const { writeText } = stubClipboard()
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:prompt')
  const open = vi.spyOn(window, 'open').mockReturnValue(null)

  return { showModal, writeText, fetch, createObjectURL, open }
}

let actions: ReturnType<typeof watchActions>

beforeEach(() => {
  actions = watchActions()
  fetchPrompt.mockResolvedValue(getPromptAnswer())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  fetchPrompt.mockReset()
})

const expectNothingHappened = () => {
  expect(actions.showModal).not.toHaveBeenCalled()
  expect(fetchPrompt).not.toHaveBeenCalled()
  expect(actions.fetch).not.toHaveBeenCalled()
  expect(actions.writeText).not.toHaveBeenCalled()
  expect(actions.createObjectURL).not.toHaveBeenCalled()
  expect(actions.open).not.toHaveBeenCalled()
  expect(screen.queryByRole('dialog')).toBeNull()
}

describe('the disabled "Ask Claude" panel', () => {
  it.each(DISABLED_STATES)('is reached by Tab, button by button, for %s', async (_, getReport) => {
    const user = userEvent.setup()
    render(<LlmSection report={getReport()} />)

    const focused: (string | null)[] = []
    for (const _name of DISABLED_BUTTONS) {
      await user.tab()
      focused.push(document.activeElement?.textContent ?? null)
    }

    expect(focused).toEqual(DISABLED_BUTTONS)
  })

  it.each(DISABLED_STATES)('does nothing when pressed, for %s', async (_, getReport) => {
    const user = userEvent.setup()
    render(<LlmSection report={getReport()} />)

    for (const name of DISABLED_BUTTONS) {
      const button = screen.getByRole('button', { name })
      await user.click(button)
      button.focus()
      await user.keyboard('{Enter}')
      await user.keyboard(' ')
    }

    expectNothingHappened()
  })
})

describe('the ready "Ask Claude" panel', () => {
  it('has enabled buttons, none described by a callout', () => {
    render(<LlmSection report={getReadyReport()} />)

    for (const name of DISABLED_BUTTONS) {
      const button = screen.getByRole('button', { name })
      expect(button).not.toHaveAttribute('aria-disabled')
      expect(button).not.toHaveAttribute('aria-describedby')
    }
  })

  // The contrast for the test above: here, pressing Ask Claude opens the dialog.
  it('opens the dialog when Ask Claude is pressed', async () => {
    const user = userEvent.setup()
    render(<LlmSection report={getReadyReport()} />)

    await user.click(screen.getByRole('button', { name: 'Ask Claude' }))

    expect(actions.showModal).toHaveBeenCalled()
  })
})
