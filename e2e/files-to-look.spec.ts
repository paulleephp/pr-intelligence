// #163 (S7-T24): the "Files to look at" card for up to 10 files, and no card for JS/TS only.
// Behaviour and text only: the user checks the look at 375 and 1280 px.
import { expect, test } from '@playwright/test'
import { analyze, cardHeadings, changedFiles, filesToLookAt, fixturePr } from './helpers'

test.describe('fixture #1: .env, a migration and package.json, plus a JS/TS file', () => {
  test.beforeEach(async ({ page }) => {
    await analyze(page, fixturePr(1))
  })

  test('shows "Files to look at (3)" just above Changed files', async ({ page }) => {
    const headings = await cardHeadings(page)
    const look = headings.indexOf('Files to look at (3)')
    expect(look).toBeGreaterThan(-1)
    expect(headings[look + 1]).toMatch(/^Changed files \(\d+\)$/)
  })

  test('lists one row per file, by kind, each with its tag', async ({ page }) => {
    const rows = filesToLookAt(page).getByRole('listitem')
    await expect(rows).toHaveCount(3)
    await expect(rows.nth(0)).toContainText('db/migrations/002_create_orders.sql')
    await expect(rows.nth(0)).toContainText('Migration added')
    await expect(rows.nth(1)).toContainText('.env')
    await expect(rows.nth(1)).toContainText('Env file')
    await expect(rows.nth(2)).toContainText('package.json')
    await expect(rows.nth(2)).toContainText('Dependencies')
  })

  test('has no groups with 10 files or fewer', async ({ page }) => {
    await expect(filesToLookAt(page).locator('details')).toHaveCount(0)
  })

  test('marks the same files Not scanned in Changed files, "Not JS or TS" on hover', async ({
    page,
  }) => {
    const table = changedFiles(page)
    for (const filename of ['db/migrations/002_create_orders.sql', '.env', 'package.json']) {
      const label = table
        .getByRole('row')
        .filter({ hasText: filename })
        .getByText('Not scanned', { exact: true })
      await expect(label, filename).toBeVisible()
      await expect(label, filename).toHaveAttribute('title', 'Not JS or TS')
    }
    const jsRow = table.getByRole('row').filter({ hasText: 'src/format.ts' })
    await expect(jsRow.getByText('Not scanned', { exact: true })).toHaveCount(0)
  })
})

test('fixture #2: only JS/TS changes, so no card', async ({ page }) => {
  await analyze(page, fixturePr(2))
  await expect(page.getByRole('heading', { name: /^Files to look at/ })).toHaveCount(0)
  await expect(changedFiles(page).getByText('Not scanned', { exact: true })).toHaveCount(0)
})
