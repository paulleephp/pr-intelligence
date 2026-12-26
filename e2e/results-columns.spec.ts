// S7.2-T8: the results grid's columns. Fixture #14 has file findings, so Files by type moves under
// Risk indicators from 1024 px; #1 has none, so it stays under Line changes. Files by type is
// rendered twice with file findings, one copy hidden at each width: exactly one shows. From
// 1024 px the columns are as even as moving Files by type can make them. How it looks is still
// the user's call.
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

/**
 * The grid's gap; for each column, how far its last shown card ends above the grid's bottom and
 * whether it holds the shown Files by type; and that card's height.
 */
const measureColumns = (page: Page) =>
  page
    .locator('.grid')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Project info' }) })
    .evaluate((grid) => {
      const shown = (cell: Element) => cell.getBoundingClientRect().height > 0
      const bottom = grid.getBoundingClientRect().bottom
      const typeCard = [...grid.querySelectorAll('section')].find(
        (section) => section.querySelector('h2')?.textContent === 'Files by type' && shown(section),
      )
      const columns = [...grid.children].map((column) => ({
        space:
          bottom -
          Math.max(
            ...[...column.children].filter(shown).map((c) => c.getBoundingClientRect().bottom),
          ),
        hasType: Boolean(typeCard && column.contains(typeCard)),
      }))
      return {
        gap: Number.parseFloat(getComputedStyle(grid).columnGap),
        typeHeight: typeCard?.getBoundingClientRect().height ?? 0,
        columns,
      }
    })

for (const pr of [WITH_FILE_FINDINGS, NO_FILE_FINDINGS]) {
  for (const width of [375, 768, 1024, 1280]) {
    test(`#${pr} at ${width} px shows Files by type once`, async ({ page }) => {
      await show(page, pr, width)

      await expect(filesByType(page).filter({ visible: true })).toHaveCount(1)
    })
  }

  for (const width of [1024, 1280]) {
    // A fixed rule can't make the columns end together, so this checks what it promises instead
    // (banh-mi's review; the user chose it, 2026-12-23): the taller column fills the grid, and
    // moving Files by type across wouldn't balance them better.
    // That only helps from the taller column, and only when the space is the card plus the gap.
    // From the shorter one it would make the difference bigger, so any space is fine there.
    test(`#${pr} at ${width} px balances the columns as well as moving Files by type can`, async ({
      page,
    }) => {
      await show(page, pr, width)
      const { gap, typeHeight, columns } = await measureColumns(page)

      expect(gap).toBeGreaterThan(0)
      expect(typeHeight).toBeGreaterThan(0)
      expect(columns).toHaveLength(2)
      const [taller, shorter] = [...columns].sort((a, b) => a.space - b.space)
      expect(taller.space).toBeLessThanOrEqual(1)
      if (taller.hasType) {
        expect(shorter.space).toBeLessThanOrEqual(typeHeight + gap)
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
