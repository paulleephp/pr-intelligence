// D23 (#200): the "Summary" sub-heading in Blast radius, checked in the design prototypes
// (design/*.html, opened as files). At 1280 px "Summary" and "Affected areas" share a line and a
// style; at 375 px "Summary" sits above the rows and "Affected areas" below them. The loading
// skeleton puts both sub-headings where the results pages do, and label-style headings show at
// normal weight. How the pages look is still the user's call.
import { pathToFileURL } from 'node:url'
import { expect, type Locator, type Page, test } from '@playwright/test'

const designPage = (name: string): string => pathToFileURL(`design/${name}.html`).href

const RESULTS_PAGES = ['analysis-files', 'analysis-empty']
const BLAST_PAGES = [...RESULTS_PAGES, 'loading']
const LABEL_HEADING_PAGES = [
  'analysis',
  'analysis-files',
  'analysis-empty',
  'landing',
  'loading-transition',
  'font-weights',
  'look-states',
]

const DESKTOP = { width: 1280, height: 900 }
const PHONE = { width: 375, height: 800 }

/** Text styles the two sub-headings must share. */
const TEXT_STYLES = [
  'font-family',
  'font-size',
  'font-weight',
  'letter-spacing',
  'text-transform',
  'color',
]

type Box = { x: number; y: number; width: number; height: number }

/** Static pages render at once, so a missing heading fails fast instead of after 30 s. */
const RENDER_TIMEOUT = 5_000

const blast = (page: Page): Locator => page.locator('.blast')

const subHeading = (page: Page, text: string): Locator =>
  blast(page).getByText(text, { exact: true })

const boxOf = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox({ timeout: RENDER_TIMEOUT })
  if (!box) {
    throw new Error('Element is not rendered')
  }
  return box
}

const textStyles = (locator: Locator): Promise<string[]> =>
  locator.evaluate((element, names) => {
    const style = getComputedStyle(element)
    return names.map((name) => style.getPropertyValue(name))
  }, TEXT_STYLES)

/** Where a sub-heading sits inside the Blast radius grid. */
const offsetInBlast = async (page: Page, text: string): Promise<{ x: number; y: number }> => {
  const grid = await boxOf(blast(page))
  const heading = await boxOf(subHeading(page, text))
  return { x: Math.round(heading.x - grid.x), y: Math.round(heading.y - grid.y) }
}

test.describe('at 1280 px', () => {
  test.use({ viewport: DESKTOP })

  for (const name of BLAST_PAGES) {
    test(`${name}: "Summary" and "Affected areas" share a line and a style`, async ({ page }) => {
      await page.goto(designPage(name))
      const summary = subHeading(page, 'Summary')
      const areas = subHeading(page, 'Affected areas')

      await expect(summary).toBeVisible()
      await expect(areas).toBeVisible()
      const summaryBox = await boxOf(summary)
      const areasBox = await boxOf(areas)
      expect(Math.abs(summaryBox.y - areasBox.y)).toBeLessThanOrEqual(1)
      expect(summaryBox.x).toBeLessThan(areasBox.x)
      expect(await textStyles(summary)).toEqual(await textStyles(areas))
    })
  }
})

test.describe('at 375 px', () => {
  test.use({ viewport: PHONE })

  for (const name of BLAST_PAGES) {
    test(`${name}: "Summary" is above the rows and "Affected areas" below`, async ({ page }) => {
      await page.goto(designPage(name))
      const summary = await boxOf(subHeading(page, 'Summary'))
      const rows = await boxOf(blast(page).locator('dl'))
      const areas = await boxOf(subHeading(page, 'Affected areas'))

      expect(summary.y + summary.height).toBeLessThanOrEqual(rows.y)
      expect(rows.y + rows.height).toBeLessThanOrEqual(areas.y)
    })
  }
})

for (const viewport of [DESKTOP, PHONE]) {
  test.describe(`loading skeleton at ${viewport.width} px`, () => {
    test.use({ viewport })

    for (const results of RESULTS_PAGES) {
      test(`puts both sub-headings where ${results} does`, async ({ page }) => {
        const expected: Record<string, { x: number; y: number }> = {}
        await page.goto(designPage(results))
        for (const text of ['Summary', 'Affected areas']) {
          expected[text] = await offsetInBlast(page, text)
        }

        await page.goto(designPage('loading'))
        const summary = await offsetInBlast(page, 'Summary')
        const areas = await offsetInBlast(page, 'Affected areas')
        expect(summary, 'Summary').toEqual(expected.Summary)
        expect(areas.x, 'Affected areas, across').toBe(expected['Affected areas'].x)
        // At 375 px "Affected areas" follows the rows, and the skeleton has fewer rows.
        if (viewport === DESKTOP) {
          expect(areas.y, 'Affected areas, down').toBe(expected['Affected areas'].y)
        }
      })
    }
  })
}

test.describe('label-style headings', () => {
  test.use({ viewport: DESKTOP })

  for (const name of LABEL_HEADING_PAGES) {
    test(`${name}: show at normal weight`, async ({ page }) => {
      await page.goto(designPage(name))
      const headings = page.locator(':is(h2, h3, h4).label')

      await expect(headings.first()).toBeAttached()
      const weights = await headings.evaluateAll((elements) =>
        elements.map((element) => [
          element.textContent?.trim(),
          getComputedStyle(element).fontWeight,
        ]),
      )
      for (const [text, weight] of weights) {
        expect(weight, `${text}`).toBe('400')
      }
    })
  }
})
