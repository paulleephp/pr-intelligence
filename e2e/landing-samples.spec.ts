// Journey 3 (S7-T34): on the landing page, pick a sample with its dot and see its results.
// The samples' counts are in the unit and component tests (samples.test.ts,
// SampleCarousel.test.tsx).
import { expect, test } from '@playwright/test'

test('a sample opens from its dot and shows its results', async ({ page }) => {
  await page.goto('/')
  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 3, name: 'Add checkout payments' }) })

  await page.getByRole('button', { name: /^Sample 2 of 3:/ }).click()

  await expect(card).toBeInViewport()
  await expect(page.getByRole('button', { name: /^Sample 2 of 3:/ })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect(card.getByRole('img', { name: /findings by severity$/ })).toBeVisible()
  await expect(card.getByText('Files by severity')).toBeVisible()
})
