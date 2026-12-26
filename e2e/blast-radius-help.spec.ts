// S7-T7 (D15): the "What is blast radius?" popups on the real report for fixture #1. Opened by a
// click, each one stays inside its card and below what opened it, at 375 px and at 1280 px.
// Hover, Tab + Escape, tap and tap outside are still the user's checks.
import { expect, type Locator, type Page, test } from '@playwright/test'
import { analyze, fixturePr } from './helpers'

const NAME = 'What is blast radius?'

type Box = { left: number; top: number; right: number; bottom: number }

/** The popup, its card and the button that opened it, measured in one go. */
const measure = (button: Locator) =>
  button.evaluate((element) => {
    const box = (el: Element | null): Box => {
      if (!el) {
        throw new Error('Element is missing')
      }
      const { left, top, right, bottom } = el.getBoundingClientRect()
      return { left, top, right, bottom }
    }
    const popup = document.getElementById(element.getAttribute('aria-controls') ?? '')
    return {
      popup: box(popup),
      card: box(element.closest('section')),
      button: box(element),
      viewport: document.documentElement.clientWidth,
    }
  })

const openEach = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 900 })
  await analyze(page, fixturePr(1))
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const buttons = page.getByRole('button', { name: NAME })
  await expect(buttons).toHaveCount(2)
  const results = []
  for (const index of [0, 1]) {
    const button = buttons.nth(index)
    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    results.push(await measure(button))
    await page.keyboard.press('Escape')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  }
  return results
}

for (const width of [375, 1280]) {
  test(`at ${width} px each popup stays inside its card, below its button`, async ({ page }) => {
    for (const { popup, card, button, viewport } of await openEach(page, width)) {
      expect(popup.left).toBeGreaterThanOrEqual(card.left)
      expect(popup.right).toBeLessThanOrEqual(card.right)
      expect(popup.right).toBeLessThanOrEqual(viewport)
      expect(popup.top).toBeGreaterThanOrEqual(button.bottom)
    }
  })
}
