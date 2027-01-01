// S7-T5: where "AI assessment" (S7-T4, D33) sits. Right after Blast radius, above Changed files
// (S8-C35), at full width; from 1024 px the "Will be sent" list and the "Ask Claude" panel side
// by side, with the "Not sent" lists right under the list (S8-C33). Below 1024 px the panel
// comes first, then the list. Fixture #18 has findings Claude can judge and findings it leaves
// out. Clicks, the dialog and how it looks are the user's checks.
import { expect, type Locator, type Page, test } from '@playwright/test'
import { analyze, cardHeadings, changedFiles, fixturePr } from './helpers'

const READY_PR = 18

const getSection = (page: Page) =>
  page
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'AI assessment' }) })

/** The "Will be sent" list, with its heading. */
const getSentList = (page: Page) =>
  getSection(page)
    .getByRole('heading', { level: 3, name: /^Will be sent \(\d+\)$/ })
    .locator('xpath=..')

/** The first "Not sent" list, with its heading. */
const getNotSentList = (page: Page) =>
  getSection(page)
    .getByRole('heading', { level: 3, name: /^Not sent/ })
    .first()
    .locator('xpath=..')

/** The panel around the "Ask Claude" button. */
const getPanel = (page: Page) =>
  getSection(page).getByRole('button', { name: 'Ask Claude', exact: true }).locator('xpath=..')

/** The boxes, all from one layout, so nothing reflows between the measurements. */
const measureBoxes = async (page: Page, ...locators: Locator[]) => {
  const handles = await Promise.all(locators.map((locator) => locator.elementHandle()))
  return page.evaluate(
    (elements) => elements.map((el) => el?.getBoundingClientRect().toJSON() as DOMRect),
    handles,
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
  test(`#${READY_PR} at ${width} px puts AI assessment after Blast radius, full width`, async ({
    page,
  }) => {
    await show(page, width)
    const headings = await cardHeadings(page)
    const [ai, files] = await measureBoxes(page, getSection(page), changedFiles(page))

    expect(headings.indexOf('AI assessment')).toBe(headings.indexOf('Blast radius') + 1)
    expect(files.y).toBeGreaterThanOrEqual(ai.y + ai.height)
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

// The grid's 24 px gap, with room for rounding: no empty space left beside a taller panel.
const MAX_GAP_ABOVE_NOT_SENT = 32

test(`#${READY_PR} at 1280 px puts "Not sent" right under the list`, async ({ page }) => {
  await show(page, 1280)
  const [list, notSent, ask] = await measureBoxes(
    page,
    getSentList(page),
    getNotSentList(page),
    getPanel(page),
  )
  const listBottom = list.y + list.height

  expect(notSent.y).toBeGreaterThanOrEqual(listBottom)
  expect(notSent.y - listBottom).toBeLessThanOrEqual(MAX_GAP_ABOVE_NOT_SENT)
  expect(ask.x).toBeGreaterThanOrEqual(notSent.x + notSent.width)
})

for (const width of [375, 800]) {
  test(`#${READY_PR} at ${width} px puts the panel above the list`, async ({ page }) => {
    await show(page, width)
    const [list, ask] = await measureBoxes(page, getSentList(page), getPanel(page))

    expect(list.y).toBeGreaterThanOrEqual(ask.y + ask.height)
    expect(Math.round(ask.x)).toBe(Math.round(list.x))
  })
}
