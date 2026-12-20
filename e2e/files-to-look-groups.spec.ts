// Journey 2 (S7-T34): a PR with many files to look at; open and close a group with the mouse
// and with the keyboard. Fixture #13: 14 files, so the card groups them. Group order, counts and
// tags are in the component tests (FilesToLookAt.test.tsx, files-to-look.test.ts).
import { expect, type Page, test } from '@playwright/test'
import { analyze, filesToLookAt, fixturePr } from './helpers'

const group = (page: Page, label: string) =>
  filesToLookAt(page)
    .locator('details')
    .filter({ has: page.locator('summary', { hasText: new RegExp(`^${label}\\s*\\d+$`) }) })

test.beforeEach(async ({ page }) => {
  await analyze(page, fixturePr(13))
})

test('a group opens and closes with the mouse', async ({ page }) => {
  const config = group(page, 'Config')
  await expect(config.getByText('tsconfig.json')).toBeHidden()
  await config.locator('summary').click()
  await expect(config.getByText('tsconfig.json')).toBeVisible()
  await config.locator('summary').click()
  await expect(config.getByText('tsconfig.json')).toBeHidden()
})

test('a group opens and closes with Enter and with Space', async ({ page }) => {
  const ci = group(page, 'CI')
  const file = ci.getByText('.github/workflows/ci.yml')
  await ci.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(file).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(file).toBeHidden()
  await page.keyboard.press('Space')
  await expect(file).toBeVisible()
  await page.keyboard.press('Space')
  await expect(file).toBeHidden()
})
