// Shared steps for the e2e specs (S7-T31), run by agents or the user with `npm run e2e`.
// Fixture PRs: https://github.com/paulleephp/pr-intelligence-fixtures#readme
import { expect, type Page } from '@playwright/test'

const FIXTURES = 'https://github.com/paulleephp/pr-intelligence-fixtures/pull/'

/** A fixture PR's URL. Each one must be listed in e2e/recorded-prs.json. */
export const fixturePr = (number: number): string => `${FIXTURES}${number}`

/** A report card (a section), found by its heading. */
const card = (page: Page, heading: RegExp) =>
  page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: heading }) })

export const changedFiles = (page: Page) => card(page, /^Changed files \(\d+\)$/)

export const filesToLookAt = (page: Page) => card(page, /^Files to look at \(\d+\)$/)

export const blastRadius = (page: Page) => card(page, /^Blast radius$/)

/** Analyzes a PR from the landing page and waits for its report. */
export const analyze = async (page: Page, url: string): Promise<void> => {
  await page.goto('/')
  await page.getByRole('textbox', { name: 'GitHub pull request URL' }).fill(url)
  await page.getByRole('button', { name: 'Analyze PR' }).click()
  await expect(changedFiles(page)).toBeVisible()
}

/** The report's card headings, top to bottom. */
export const cardHeadings = (page: Page): Promise<string[]> =>
  page.getByRole('heading', { level: 2 }).allTextContents()
