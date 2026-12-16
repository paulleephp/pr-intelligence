// Journey 1 (S7-T34): paste a PR URL, analyze it, and see the files PR Intelligence didn't scan.
// Fixture #1: .env, a migration and package.json, plus a JS/TS file. The details (rows, tags,
// counts) are in the component tests: FilesToLookAt.test.tsx, ChangedFilesTable*.test.tsx.
import { expect, test } from '@playwright/test'
import { analyze, cardHeadings, changedFiles, filesToLookAt, fixturePr } from './helpers'

test('analyzes a PR and points out the files it did not scan', async ({ page }) => {
  await analyze(page, fixturePr(1))

  await expect(filesToLookAt(page)).toBeVisible()
  const headings = await cardHeadings(page)
  const look = headings.findIndex((heading) => heading.startsWith('Files to look at'))
  expect(headings[look + 1]).toMatch(/^Changed files/)

  const envRow = changedFiles(page).getByRole('row').filter({ hasText: '.env' })
  const label = envRow.getByText('Not scanned', { exact: true })
  await expect(label).toBeVisible()
  await expect(label).toHaveAttribute('title', 'Not JS or TS')
})
