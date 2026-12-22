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

const SUB_HEADINGS = ['Summary', 'Affected areas']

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

/** Where a sub-heading sits inside the Blast radius grid, both measured in one go. */
const offsetInBlast = (page: Page, text: string): Promise<{ x: number; y: number }> =>
  subHeading(page, text).evaluate(
    (heading) => {
      const grid = heading.closest('.blast')?.getBoundingClientRect()
      const box = heading.getBoundingClientRect()
      if (!grid) {
        throw new Error('Sub-heading is outside .blast')
      }
      return { x: Math.round(box.x - grid.x), y: Math.round(box.y - grid.y) }
    },
    undefined,
    { timeout: RENDER_TIMEOUT },
  )

/** Opens a design page once its fonts have loaded, so nothing moves while it's measured. */
const openDesignPage = async (page: Page, name: string): Promise<void> => {
  await page.goto(designPage(name))
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

test.describe('at 1280 px', () => {
  test.use({ viewport: DESKTOP })

  for (const name of BLAST_PAGES) {
    test(`${name}: "Summary" and "Affected areas" share a line and a style`, async ({ page }) => {
      await openDesignPage(page, name)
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
      await openDesignPage(page, name)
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
      test(`puts both sub-headings where ${results} does, in its style`, async ({ page }) => {
        const offsets: Record<string, { x: number; y: number }> = {}
        const styles: Record<string, string[]> = {}
        await openDesignPage(page, results)
        for (const text of SUB_HEADINGS) {
          offsets[text] = await offsetInBlast(page, text)
          styles[text] = await textStyles(subHeading(page, text))
        }

        await openDesignPage(page, 'loading')
        const summary = await offsetInBlast(page, 'Summary')
        const areas = await offsetInBlast(page, 'Affected areas')
        expect(summary, 'Summary').toEqual(offsets.Summary)
        expect(areas.x, 'Affected areas, across').toBe(offsets['Affected areas'].x)
        // At 375 px "Affected areas" follows the rows, and the skeleton has fewer rows.
        if (viewport === DESKTOP) {
          expect(areas.y, 'Affected areas, down').toBe(offsets['Affected areas'].y)
        }
        // The skeleton's sub-headings are <p>, the results' are <h3>: same look all the same.
        for (const text of SUB_HEADINGS) {
          expect(await textStyles(subHeading(page, text)), `${text} style`).toEqual(styles[text])
        }
      })
    }
  })
}

test.describe('label-style headings', () => {
  test.use({ viewport: DESKTOP })

  for (const name of LABEL_HEADING_PAGES) {
    test(`${name}: show at normal weight`, async ({ page }) => {
      await openDesignPage(page, name)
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
