// S7.4-T1: the results grid's columns. From 1024 px Files by type ends the column that is shorter
// without it, measured in the browser (a tie goes right), so the columns are as even as moving it
// can make them. Fixture #14 has file findings and #1 has none. Files by type has a copy at the
// end of each column, and exactly one shows. How it looks is still the user's call.
import { expect, type Page, test } from '@playwright/test'
import { MOVING_CARD_ATTR } from '../app/components/_lib/use-shorter-column'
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
 * The grid's gap; for each column, how far its last shown card ends above the grid's bottom, its
 * height without Files by type (as the app measures it, rounded) and whether it holds the shown
 * Files by type; and that card's height.
 */
const measureColumns = (page: Page) =>
  page
    .locator('.grid')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Project info' }) })
    .evaluate((grid, movingCard) => {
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
        ownHeight: Math.round(
          Math.max(
            0,
            ...[...column.children]
              .filter((c) => shown(c) && !c.hasAttribute(movingCard))
              .map((c) => c.getBoundingClientRect().bottom),
          ) - column.getBoundingClientRect().top,
        ),
        hasType: Boolean(typeCard && column.contains(typeCard)),
      }))
      return {
        gap: Number.parseFloat(getComputedStyle(grid).columnGap),
        typeHeight: typeCard?.getBoundingClientRect().height ?? 0,
        columns,
      }
    }, MOVING_CARD_ATTR)

for (const pr of [WITH_FILE_FINDINGS, NO_FILE_FINDINGS]) {
  for (const width of [375, 768, 1024, 1280]) {
    test(`#${pr} at ${width} px shows Files by type once`, async ({ page }) => {
      await show(page, pr, width)

      await expect(filesByType(page).filter({ visible: true })).toHaveCount(1)
    })
  }

  for (const width of [1024, 1280]) {
    // The columns can't always end together, so this checks what the rule promises instead
    // (S7.2-T8's check, kept for S7.4-T1): the taller column fills the grid, and moving Files by
    // type across wouldn't balance them better.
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

    // S7.4-T1: the rule itself. Its copies are left out of each column's height, as in the app.
    test(`#${pr} at ${width} px puts Files by type in the column that is shorter without it`, async ({
      page,
    }) => {
      await show(page, pr, width)
      const { columns } = await measureColumns(page)

      const [left, right] = columns
      const shorter = left.ownHeight < right.ownHeight ? left : right
      expect(shorter.hasType).toBe(true)
      expect(columns.filter((column) => column.hasType)).toHaveLength(1)
    })
  }
}
