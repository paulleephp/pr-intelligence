// #163 (S7-T24): the landing page samples, recounted for S7-T22 and S7-T25. Each sample card's
// Severity distribution legend shows the count per level.
import { expect, type Page, test } from '@playwright/test'

const SAMPLES = [
  ['Add password reset by email', { Critical: 0, High: 1, Medium: 0, Low: 2 }],
  ['Add checkout payments', { Critical: 1, High: 2, Medium: 0, Low: 0 }],
] as const

/** A sample card's Severity distribution block. */
const distribution = (page: Page, title: string) =>
  page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 3, name: title }) })
    .getByRole('heading', { level: 4, name: 'Severity distribution' })
    .locator('..')

for (const [title, counts] of SAMPLES) {
  test(`sample "${title}" shows its finding counts`, async ({ page }) => {
    await page.goto('/')
    const block = distribution(page, title)
    const total = Object.values(counts).reduce<number>((sum, count) => sum + count, 0)
    await expect(block.getByRole('img', { name: `${total} findings by severity` })).toBeAttached()
    for (const [level, count] of Object.entries(counts)) {
      const item = block.getByRole('listitem').filter({ hasText: new RegExp(`^${level}\\s*\\d+$`) })
      await expect(item, level).toHaveText(new RegExp(`^${level}\\s*${count}$`))
    }
  })
}
