// S7.2-T8: the results grid's columns. Fixture #14 has file findings, so Files by type moves under
// Risk indicators from 1024 px; #1 has none, so it stays under Line changes. Files by type is
// rendered twice with file findings, one copy hidden at each width: exactly one shows. From
// 1024 px neither column ends more than the grid gap above the other. How it looks is still the
// user's call.
import { expect, type Page, test } from '@playwright/test'
import { analyze, fixturePr } from './helpers'

const WITH_FILE_FINDINGS = 14
const NO_FILE_FINDINGS = 1

const filesByType = (page: Page) =>
  page.getByRole('heading', { level: 2, name: 'Files by type', exact: true })

const show = async (page: Page, pr: number, width: number) => {
  await page.setViewportSize({ width, height: 900 })
  await analyze(page, fixturePr(pr))
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

/** The grid's gap, and how far each column's last shown card ends above the grid's bottom. */
const spaceUnderColumns = (page: Page) =>
  page
    .locator('.grid')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Project info' }) })
    .evaluate((grid) => {
      const bottom = grid.getBoundingClientRect().bottom
      const columns = [...grid.children].map((column) => {
        const shown = [...column.children].filter((cell) => cell.getBoundingClientRect().height > 0)
        return bottom - Math.max(...shown.map((cell) => cell.getBoundingClientRect().bottom))
      })
      return { gap: Number.parseFloat(getComputedStyle(grid).columnGap), columns }
    })

for (const pr of [WITH_FILE_FINDINGS, NO_FILE_FINDINGS]) {
  for (const width of [375, 768, 1024, 1280]) {
    test(`#${pr} at ${width} px shows Files by type once`, async ({ page }) => {
      await show(page, pr, width)

      await expect(filesByType(page).filter({ visible: true })).toHaveCount(1)
    })
  }

  for (const width of [1024, 1280]) {
    test(`#${pr} at ${width} px leaves no gap taller than the grid gap under either column`, async ({
      page,
    }) => {
      await show(page, pr, width)
      const { gap, columns } = await spaceUnderColumns(page)

      expect(gap).toBeGreaterThan(0)
      expect(columns).toHaveLength(2)
      for (const space of columns) {
        expect(space).toBeLessThanOrEqual(gap)
      }
    })
  }
}

test(`#${WITH_FILE_FINDINGS} at 1280 px puts Files by type under Risk indicators`, async ({
  page,
}) => {
  await show(page, WITH_FILE_FINDINGS, 1280)
  const risk = await page.getByRole('heading', { level: 2, name: 'Risk indicators' }).boundingBox()
  const type = await filesByType(page).filter({ visible: true }).boundingBox()

  expect(Math.abs((type?.x ?? -1) - (risk?.x ?? -2))).toBeLessThanOrEqual(1)
  expect(type?.y ?? 0).toBeGreaterThan(risk?.y ?? 0)
})
