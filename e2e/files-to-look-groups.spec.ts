// #163 (S7-T24): over 10 files, the "Files to look at" card groups them by kind, closed, with
// counts; each group opens and closes by click, Enter and Space. Fixture #13: 14 files.
// The arrow's direction is visual: the user checks it.
import { expect, type Page, test } from '@playwright/test'
import { analyze, filesToLookAt, fixturePr } from './helpers'

const GROUPS = [
  ['Migrations', 1],
  ['Env files', 1],
  ['Config', 3],
  ['Dependencies', 2],
  ['CI', 2],
  ['Infrastructure', 3],
  ['Scripts', 2],
] as const

/** A group's summary text: its label, then its count. */
const summaryText = (label: string, count = '\\d+') => new RegExp(`^${label}\\s*${count}$`)

const group = (page: Page, label: string) =>
  filesToLookAt(page)
    .locator('details')
    .filter({ has: page.locator('summary', { hasText: summaryText(label) }) })

const row = (page: Page, label: string, filename: string) =>
  group(page, label).getByRole('listitem').filter({ hasText: filename })

test.beforeEach(async ({ page }) => {
  await analyze(page, fixturePr(13))
})

test('shows "Files to look at (14)" in closed groups, in order, with counts', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Files to look at (14)' })).toBeVisible()
  await expect(filesToLookAt(page).locator('summary')).toHaveText(
    GROUPS.map(([label, count]) => summaryText(label, String(count))),
  )
  for (const [label, count] of GROUPS) {
    await expect(group(page, label), label).not.toHaveAttribute('open')
    await expect(
      group(page, label).getByRole('listitem', { includeHidden: true }),
      label,
    ).toHaveCount(count)
  }
})

test('a group opens and closes with a click', async ({ page }) => {
  const config = group(page, 'Config')
  await config.locator('summary').click()
  await expect(config).toHaveAttribute('open')
  await expect(config.getByText('tsconfig.json')).toBeVisible()
  await config.locator('summary').click()
  await expect(config).not.toHaveAttribute('open')
})

test('a group opens and closes with Enter and with Space', async ({ page }) => {
  const ci = group(page, 'CI')
  await ci.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(ci).toHaveAttribute('open')
  await page.keyboard.press('Enter')
  await expect(ci).not.toHaveAttribute('open')
  await page.keyboard.press('Space')
  await expect(ci).toHaveAttribute('open')
  await page.keyboard.press('Space')
  await expect(ci).not.toHaveAttribute('open')
})

test('Scripts: a permission change, and a second kind as "also Security"', async ({ page }) => {
  await group(page, 'Scripts').locator('summary').click()
  const deploy = row(page, 'Scripts', 'scripts/deploy.sh')
  const rotate = row(page, 'Scripts', 'scripts/security/rotate-keys.sh')
  await expect(deploy.getByText('Likely a permission change', { exact: true })).toBeVisible()
  await expect(rotate.getByText('also Security', { exact: true })).toBeVisible()
})

test('Migrations: the row says what changed', async ({ page }) => {
  await group(page, 'Migrations').locator('summary').click()
  const migration = row(page, 'Migrations', 'db/migrations/002_add_order_notes.sql')
  await expect(migration.getByText('Added', { exact: true })).toBeVisible()
})
