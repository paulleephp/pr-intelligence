/**
 * The "Ask Claude" panel where nothing can be sent (S8-C31): its three buttons stay, disabled,
 * each described by the state's callout.
 */
import { screen } from '@testing-library/react'
import { expect } from 'vitest'
import type { PRReport } from '@/types/ui/report'
import {
  getAllDeterministicReport,
  getGeneralReviewReport,
  getHeldBackReport,
  getNoFindingsReport,
  getPrivateReport,
  getTooLargeReport,
  overridePreview,
} from './llm-fixtures'

export const DISABLED_BUTTONS = ['Ask Claude', 'Copy for Claude', 'Download prompt']

const getGeneralTooLargeReport = (): PRReport =>
  overridePreview(getGeneralReviewReport(), { available: false, reason: 'too-large' })

/** Every state where nothing can be sent, each with the report that shows it. */
export const DISABLED_STATES: [string, () => PRReport][] = [
  ['a private repository', getPrivateReport],
  ['no findings', getNoFindingsReport],
  ['all findings deterministic', getAllDeterministicReport],
  ['every finding held back', getHeldBackReport],
  ['a findings prompt over the limit', () => getTooLargeReport(58_400)],
  ['a general review that is too large', getGeneralTooLargeReport],
]

/**
 * The panel's buttons, in order, each aria-disabled (not `disabled`, so Tab reaches it) and
 * described by the callout, whose text includes `reason`.
 */
export const expectDisabledPanel = (reason: string) => {
  const buttons = screen.getAllByRole('button')

  expect(buttons.map((button) => button.textContent)).toEqual(DISABLED_BUTTONS)
  for (const button of buttons) {
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).not.toHaveAttribute('disabled')
    expect(button).toHaveAccessibleDescription(expect.stringContaining(reason))
  }
}
