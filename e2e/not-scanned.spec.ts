// #163 (S7-T24): with no findings, Risk indicators says how many files weren't scanned and why.
// Fixture #3: a binary image and a pure rename (GitHub sends no diff for either) and a text file.
import { expect, test } from '@playwright/test'
import { analyze, fixturePr } from './helpers'

const SENTENCE = "3 files weren't scanned (2 no diff, 1 not JS or TS)."

test("fixture #3: no findings, and the files that weren't scanned, with reasons", async ({
  page,
}) => {
  await analyze(page, fixturePr(3))
  const risk = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Risk indicators' }) })
  await expect(risk.getByText('No risky changes detected', { exact: true })).toBeVisible()
  await expect(risk.getByText(SENTENCE, { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Files to look at/ })).toHaveCount(0)
})
