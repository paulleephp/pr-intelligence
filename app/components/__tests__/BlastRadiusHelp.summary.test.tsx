/**
 * The "What is blast radius?" help in the summary's Blast radius tile (S7-T7): its own button and
 * popup next to the section's, and a placeholder of the same size in the loading skeleton, so
 * nothing moves when results arrive. The button's behaviour is in BlastRadiusHelp.test.tsx.
 */
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PRResults } from '../PRResults'
import { PRResultsSkeleton } from '../PRResultsSkeleton'
import { mixedReport } from './report-fixtures'

const NAME = 'What is blast radius?'

const popupOf = (button: HTMLElement) =>
  document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement

describe('help in the results', () => {
  it('has a button in the summary tile and one in the section, each with its own popup', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const buttons = screen.getAllByRole('button', { name: NAME })
    const ids = buttons.map((button) => button.getAttribute('aria-controls'))

    expect(buttons).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    for (const button of buttons) expect(popupOf(button)).not.toBeNull()
  })

  it('puts the summary button right after the tile label "Blast radius"', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const label = screen
      .getAllByText('Blast radius')
      .find((el) => el.tagName !== 'H2') as HTMLElement

    expect(within(label).getByRole('button', { name: NAME })).toBe(label.lastElementChild)
  })

  it('opens only the popup of the button used', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const [summary, section] = screen.getAllByRole('button', { name: NAME }) as HTMLElement[]

    fireEvent.click(summary as HTMLElement, { detail: 1 })

    expect(summary).toHaveAttribute('aria-expanded', 'true')
    expect(popupOf(summary as HTMLElement)).toBeVisible()
    expect(section).toHaveAttribute('aria-expanded', 'false')
    expect(popupOf(section as HTMLElement)).not.toBeVisible()
  })

  it('closes the open popup when the other button is pressed', () => {
    render(<PRResults report={mixedReport()} loading={false} />)
    const [summary, section] = screen.getAllByRole('button', { name: NAME }) as HTMLElement[]

    fireEvent.click(summary as HTMLElement, { detail: 1 })
    fireEvent.pointerDown(section as HTMLElement)

    expect(summary).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('help in the loading skeleton', () => {
  it('keeps a hidden 24 px placeholder after "Blast radius", and no button', () => {
    render(<PRResultsSkeleton />)
    const label = screen.getByText('Blast radius', { selector: 'p > span' })
    const placeholder = label.lastElementChild

    expect(screen.queryByRole('button', { name: NAME })).toBeNull()
    expect(placeholder).toHaveAttribute('aria-hidden', 'true')
    expect(placeholder).toHaveClass('size-6')
  })
})
