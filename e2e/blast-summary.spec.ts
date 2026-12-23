// S7-T40 (D23): the "Summary" sub-heading in Blast radius, on the real report for fixture #1.
// From 1024 px "Summary" and "Affected areas" share a line; below that, "Summary" sits above the
// rows and "Affected areas" below them. The design prototypes are checked in
// design-blast-summary.spec.ts. Whether the skeleton-to-results swap jumps is still the user's call.
import { expect, type Page, test } from '@playwright/test'
import { analyze, blastRadius, fixturePr } from './helpers'

type Box = { x: number; y: number; right: number; bottom: number }

/** The two sub-headings and the rows, measured in one go once fonts have loaded. */
const measure = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 900 })
  await analyze(page, fixturePr(1))
  await expect(blastRadius(page).getByRole('heading', { level: 3 })).toHaveCount(2)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  return blastRadius(page).evaluate((section) => {
    const box = (element: Element | null | undefined): Box => {
      if (!element) {
        throw new Error('Element is missing')
      }
      const { x, y, right, bottom } = element.getBoundingClientRect()
      return { x, y, right, bottom }
    }
    const heading = (text: string) =>
      [...section.querySelectorAll('h3')].find((h) => h.textContent?.trim() === text)
    return {
      summary: box(heading('Summary')),
      areas: box(heading('Affected areas')),
      rows: box(section.querySelector('dl')),
    }
  })
}

for (const width of [1024, 1280]) {
  test(`at ${width} px "Summary" and "Affected areas" share a line, "Summary" first`, async ({
    page,
  }) => {
    const { summary, areas, rows } = await measure(page, width)

    expect(Math.abs(summary.y - areas.y)).toBeLessThanOrEqual(1)
    expect(summary.right).toBeLessThan(areas.x)
    expect(summary.bottom).toBeLessThanOrEqual(rows.y)
  })
}

for (const width of [375, 768]) {
  test(`at ${width} px "Summary" is above the rows and "Affected areas" below`, async ({
    page,
  }) => {
    const { summary, areas, rows } = await measure(page, width)

    expect(summary.bottom).toBeLessThanOrEqual(rows.y)
    expect(rows.bottom).toBeLessThanOrEqual(areas.y)
    expect(Math.abs(summary.x - rows.x)).toBeLessThanOrEqual(1)
  })
}
