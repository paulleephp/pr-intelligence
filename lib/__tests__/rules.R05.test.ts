/** R05 - test files removed (path rule, TEST_PATHS in lib/diff/constants/paths.ts). */
import { describe, expect, it } from 'vitest'
import { getFileType } from '@/lib/diff/file-type'
import { FIXTURE_PATHS, pathRuleIds, ruleIds } from './fixtures/rules'

describe('R05 - test files removed', () => {
  // Reviewer issue 4: path rules still run when GitHub sends no patch.
  it('flags a deleted test file with no patch as R05', () => {
    expect(pathRuleIds('src/__tests__/billing.test.ts', 'removed')).toContain('R05')
  })

  // Decision (2026-11-22): fixture folders count as test paths. TEST_PATHS is shared, so this applies
  // to file type and R05 as well as to the R03 skip (rules.R03.skips.test.ts).
  it.each(FIXTURE_PATHS)('classifies %s as a test file', (filename) => {
    expect(getFileType(filename)).toBe('tests')
  })

  it('flags deleting a JS/TS fixture file as R05 (test removal)', () => {
    expect(ruleIds('src/fixtures/github.ts', 'removed')).toContain('R05')
  })

  // S7-T22: a removed non-JS/TS test file goes on the files-to-review list instead
  // (files-to-review.test.ts).
  it('gives a removed non-JS/TS fixture no R05', () => {
    expect(ruleIds('src/fixtures/github.json', 'removed')).toEqual([])
  })
})
