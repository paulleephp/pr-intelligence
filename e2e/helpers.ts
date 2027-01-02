// Shared steps for the e2e specs, run by agents or the user with `pnpm run e2e`. By default they
// replay the synthetic PRs in e2e/synthetic/ (`pnpm run e2e:generate`); with `--recorded` or
// `--live`, the fixture PRs they mirror, by the same numbers:
// https://github.com/paulleephp/pr-intelligence-fixtures#readme
import { resolve } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { syntheticPrUrl } from '../lib/github/e2e/synthetic/github-data'

const FIXTURES = 'https://github.com/paulleephp/pr-intelligence-fixtures/pull/'
const SYNTHETIC_DIR = resolve('e2e/synthetic')

// scripts/e2e.mjs points E2E_RECORDINGS_DIR at e2e/synthetic unless told otherwise.
const isSynthetic = (): boolean => {
  const dir = process.env.E2E_RECORDINGS_DIR

  return process.env.E2E_RECORDINGS === '1' && dir !== undefined && resolve(dir) === SYNTHETIC_DIR
}

/**
 * The URL of PR `number`: the synthetic one, or the fixture PR it mirrors. A fixture PR must be
 * listed in e2e/recorded-prs.json.
 */
export const getPrUrl = (number: number): string =>
  isSynthetic() ? syntheticPrUrl(number) : `${FIXTURES}${number}`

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
