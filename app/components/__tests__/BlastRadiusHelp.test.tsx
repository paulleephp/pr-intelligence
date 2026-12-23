/**
 * The "What is blast radius?" help (S7-T7, D15): a button after the Blast radius heading and
 * its popup (blast-radius/BlastRadiusHelp.tsx, _lib/use-help-popup.ts). It opens on hover,
 * keyboard focus and click or tap; a pointer click pins it. How it is placed at 375 px is in
 * e2e/blast-radius-help.spec.ts. Summary tile and skeleton: BlastRadiusHelp.summary.test.tsx.
 */
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BLAST_RADIUS_HELP_TEXT } from '../_lib/blast-radius'
import { renderSection } from './blast-radius-utils'

const button = () => screen.getByRole('button', { name: 'What is blast radius?' })
const popup = () => document.getElementById(button().getAttribute('aria-controls') ?? '')
const isOpen = () => button().getAttribute('aria-expanded') === 'true' && !popup()?.hidden

/** A mouse click or tap sends detail ≥ 1; Enter or Space on a button sends a click with 0. */
const pointerClick = () => fireEvent.click(button(), { detail: 1 })
const keyClick = () => fireEvent.click(button(), { detail: 0 })
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

afterEach(() => {
  vi.useRealTimers()
})

describe('the help button', () => {
  it('sits outside the heading, so the heading is still named "Blast radius"', () => {
    renderSection()

    const heading = screen.getByRole('heading', { level: 2, name: 'Blast radius' })
    expect(heading).not.toContainElement(button())
    expect(heading.nextElementSibling).toBe(button())
  })

  it('is a real button, closed, tied to its popup by aria-controls and aria-describedby', () => {
    renderSection()
    const id = button().getAttribute('aria-controls')

    expect(button()).toHaveAttribute('type', 'button')
    expect(button()).toHaveAttribute('aria-expanded', 'false')
    expect(id).toBeTruthy()
    expect(button()).toHaveAttribute('aria-describedby', id)
    expect(popup()).not.toBeNull()
    expect(popup()).not.toBeVisible()
  })

  it('has a 24 px target', () => {
    renderSection()

    expect(button()).toHaveClass('size-6')
  })

  it('shows the two-sentence help text in the popup and as the button description', () => {
    renderSection()
    pointerClick()

    expect(popup()).toHaveTextContent(BLAST_RADIUS_HELP_TEXT)
    expect(button()).toHaveAccessibleDescription(BLAST_RADIUS_HELP_TEXT)
  })
})

describe('click or tap', () => {
  it('opens on a click and pins it: blur and the pointer leaving keep it open', () => {
    vi.useFakeTimers()
    renderSection()

    fireEvent.mouseEnter(button())
    fireEvent.focus(button())
    pointerClick()
    fireEvent.blur(button())
    fireEvent.mouseLeave(button())
    wait(1000)

    expect(isOpen()).toBe(true)
  })

  it('closes on a second click', () => {
    renderSection()

    pointerClick()
    pointerClick()

    expect(isOpen()).toBe(false)
  })
})

describe('keyboard', () => {
  it('opens on focus and closes on blur, never pinned by focus alone', () => {
    renderSection()

    fireEvent.focus(button())
    expect(isOpen()).toBe(true)
    fireEvent.blur(button())
    expect(isOpen()).toBe(false)
  })

  it('toggles with Enter or Space while focused', () => {
    renderSection()

    fireEvent.focus(button())
    keyClick()
    expect(isOpen()).toBe(false)
    keyClick()
    expect(isOpen()).toBe(true)
    keyClick()
    expect(isOpen()).toBe(false)
  })

  it('closes on Escape, even when pinned', () => {
    renderSection()

    pointerClick()
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(isOpen()).toBe(false)
  })

  it('stays open on other keys', () => {
    renderSection()

    pointerClick()
    fireEvent.keyDown(document, { key: 'Tab' })

    expect(isOpen()).toBe(true)
  })
})

describe('hover', () => {
  it('opens on hover and closes 150 ms after the pointer leaves', () => {
    vi.useFakeTimers()
    renderSection()

    fireEvent.mouseEnter(button())
    expect(isOpen()).toBe(true)
    fireEvent.mouseLeave(button())
    wait(149)
    expect(isOpen()).toBe(true)
    wait(1)
    expect(isOpen()).toBe(false)
  })

  it('stays open while the pointer moves onto the popup, then closes when it leaves that', () => {
    vi.useFakeTimers()
    renderSection()

    fireEvent.mouseEnter(button())
    fireEvent.mouseLeave(button())
    wait(100)
    fireEvent.mouseEnter(popup() as HTMLElement)
    wait(500)
    expect(isOpen()).toBe(true)
    fireEvent.mouseLeave(popup() as HTMLElement)
    wait(150)
    expect(isOpen()).toBe(false)
  })
})

describe('pointerdown', () => {
  it('closes on a pointerdown outside, even when pinned', () => {
    renderSection()

    pointerClick()
    fireEvent.pointerDown(screen.getByRole('heading', { level: 2 }))

    expect(isOpen()).toBe(false)
  })

  it('stays open on a pointerdown inside the popup or on the button', () => {
    renderSection()

    pointerClick()
    fireEvent.pointerDown(popup() as HTMLElement)
    fireEvent.pointerDown(button())

    expect(isOpen()).toBe(true)
  })
})
