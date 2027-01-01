/**
 * The "Ask Claude" panel where nothing can be sent (S8-C31): its three buttons stay, disabled,
 * each described by the state's callout.
 */
import { screen } from '@testing-library/react'
import { expect } from 'vitest'

export const DISABLED_BUTTONS = ['Ask Claude', 'Copy for Claude', 'Download prompt']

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
