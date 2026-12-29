// S7-T5: where "AI assessment" (S7-T4, D33) sits. Below the rule results at full width; from
// 1024 px the "Will be sent" list and the "Ask Claude" panel side by side, below it one above the
// other. Fixture #14 has findings Claude can judge. Clicks, the dialog and how it looks are the
// user's checks.
import { expect, type Locator, type Page, test } from '@playwright/test'
import { analyze, cardHeadings, changedFiles, fixturePr } from './helpers'

const READY_PR = 14

const getSection = (page: Page) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'AI assessment' }) })

/** The "Will be sent" list, with its heading. */
const getSentList = (page: Page) =>
  getSection(page)
    .getByRole('heading', { level: 3, name: /^Will be sent \(\d+\)$/ })
    .locator('xpath=..')

/** The panel around the "Ask Claude" button. */
const getPanel = (page: Page) =>
  getSection(page).getByRole('button', { name: 'Ask Claude', exact: true }).locator('xpath=..')

/** Both measureBoxes from one layout, so nothing reflows between the two measurements. */
const measureBoxes = async (page: Page, first: Locator, second: Locator) => {
  const [a, b] = await Promise.all([first.elementHandle(), second.elementHandle()])
  return page.evaluate(
    (elements) => elements.map((el) => el?.getBoundingClientRect().toJSON() as DOMRect),
    [a, b],
  )
}

// Waits for the web fonts, as results-columns.spec.ts does: a late font reflows the text.
const show = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 900 })
  await analyze(page, fixturePr(READY_PR))
  await expect(getPanel(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

for (const width of [375, 768, 1024, 1280]) {
  test(`#${READY_PR} at ${width} px puts AI assessment last, as wide as Changed files`, async ({
    page,
  }) => {
    await show(page, width)
    const headings = await cardHeadings(page)
    const [ai, files] = await measureBoxes(page, getSection(page), changedFiles(page))

    expect(headings.at(-1)).toBe('AI assessment')
    expect(ai.y).toBeGreaterThanOrEqual(files.y + files.height)
    expect(Math.round(ai.x)).toBe(Math.round(files.x))
    expect(Math.round(ai.width)).toBe(Math.round(files.width))
  })
}

for (const width of [1024, 1280]) {
  test(`#${READY_PR} at ${width} px puts the list and the panel side by side`, async ({ page }) => {
    await show(page, width)
    const [list, ask] = await measureBoxes(page, getSentList(page), getPanel(page))

    expect(ask.x).toBeGreaterThanOrEqual(list.x + list.width)
    expect(Math.round(ask.y)).toBe(Math.round(list.y))
    // 3fr to 2fr: the list is the wider of the two.
    expect(list.width).toBeGreaterThan(ask.width)
  })
}

for (const width of [375, 768]) {
  test(`#${READY_PR} at ${width} px puts the panel below the list`, async ({ page }) => {
    await show(page, width)
    const [list, ask] = await measureBoxes(page, getSentList(page), getPanel(page))

    expect(ask.y).toBeGreaterThanOrEqual(list.y + list.height)
    expect(Math.round(ask.x)).toBe(Math.round(list.x))
  })
}
