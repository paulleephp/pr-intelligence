// Smoke spec (S7-T30): the page loads and analyzes one recorded fixture PR end to end. Only the
// user runs it (`npm run e2e`); agents never start a browser. Record it first with
// `npm run e2e:record` (its URL is in e2e/recorded-prs.json).
import { expect, test } from '@playwright/test'

const FIXTURE_PR = 'https://github.com/paulleephp/pr-intelligence-fixtures/pull/2'

test('analyzes a recorded fixture PR', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('textbox', { name: 'GitHub pull request URL' }).fill(FIXTURE_PR)
  await page.getByRole('button', { name: 'Analyze PR' }).click()

  await expect(page.getByRole('heading', { name: '3. JS/TS only' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Changed files (2)' })).toBeVisible()
})
