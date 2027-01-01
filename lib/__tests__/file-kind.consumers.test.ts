/**
 * Every feature skips the same files: review size, blast radius, the code rules, "Ask Claude" and
 * file types each use lib/diff/util/file-kind.ts. R03 still checks fixtures for token formats.
 */
import { describe, expect, it } from 'vitest'
import { getBlastRadius } from '@/lib/diff/blast-radius'
import { analyzeDiff } from '@/lib/diff/core'
import { getFileType } from '@/lib/diff/file-type'
import { countReviewLines } from '@/lib/diff/review-size'
import { fileLeftOutReason } from '@/lib/llm/decide'
import { OUTCOMES } from '@/lib/llm/outcomes'
import { isSendableFile } from '@/lib/llm/paths'
import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { MOCK_SECRETS } from './fixtures/rules'

type Kind = 'test' | 'fixture' | 'config' | 'app'

// R06 (a weak hash) on one added line: a code rule finds it wherever the code rules run.
const getHashFile = (filename: string): ChangedFile => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -0,0 +1 @@\n+const d = md5(input);',
})

const PATHS: [string, Kind][] = [
  ['src/auth.test.ts', 'test'],
  ['src/__tests__/login.ts', 'test'],
  ['src/__fixtures__/users.ts', 'fixture'],
  ['vite.config.ts', 'config'],
  ['.eslintrc.js', 'config'],
  ['.prettierrc.cjs', 'config'],
  ['src/app.config.ts', 'app'],
]

const SKIPPED = PATHS.filter(([, kind]) => kind !== 'app')

const getRuleIds = (file: ChangedFile): string[] =>
  analyzeDiff([file]).aggregate.findings.map(({ ruleId }) => ruleId)

describe('the files every feature skips', () => {
  it.each(SKIPPED)('review size and the largest file leave out %s (%s)', (filename) => {
    const file = getHashFile(filename)

    expect(countReviewLines([file]).has(filename)).toBe(false)
    expect(getBlastRadius([file]).largestFile).toBeNull()
  })

  it.each(SKIPPED)('spread leaves out %s (%s)', (filename) => {
    expect(getBlastRadius([getHashFile(filename)]).spread.modules).toEqual([])
  })

  it.each(SKIPPED)('the code rules leave out %s (%s)', (filename) => {
    expect(getRuleIds(getHashFile(filename))).not.toContain(RULE_IDS.CRYPTO_ALGO)
  })

  it.each(SKIPPED)('"Ask Claude" sends nothing from %s (%s)', (filename) => {
    expect(isSendableFile(filename)).toBe(false)
  })
})

describe('what each feature says about a skipped file', () => {
  it.each([
    ['test', OUTCOMES.test],
    ['fixture', OUTCOMES.test],
    ['config', OUTCOMES.neverSentPath],
  ])(`"Ask Claude" leaves out a %s file with its reason`, (kind, outcome) => {
    for (const [filename] of SKIPPED.filter(([, k]) => k === kind)) {
      expect(fileLeftOutReason(filename, new Set())).toEqual(outcome)
    }
  })

  it.each([
    ['src/auth.test.ts', 'tests'],
    ['src/__fixtures__/users.ts', 'tests'],
    ['vite.config.ts', 'config'],
    ['.eslintrc.js', 'config'],
  ])('the file type of %s is %s', (filename, type) => {
    expect(getFileType(filename)).toBe(type)
  })

  // A test counts as a test; a fixture or tool config file is neither test nor source.
  it.each([
    ['src/auth.test.ts', 0, 1],
    ['src/__fixtures__/users.ts', 0, 0],
    ['vite.config.ts', 0, 0],
    ['.eslintrc.js', 0, 0],
  ])('the test signal counts %s as %i source and %i test files', (filename, source, tests) => {
    const { tests: signal } = getBlastRadius([getHashFile(filename)])

    expect(signal).toMatchObject({ sourceFiles: source, testFiles: tests })
  })
})

// Known tools only: an `app.config.ts` is the app's own code.
describe('src/app.config.ts, which no known tool owns', () => {
  const filename = 'src/app.config.ts'
  const file = getHashFile(filename)

  it('is counted by review size and is the largest file', () => {
    expect(countReviewLines([file]).get(filename)).toBe(1)
    expect(getBlastRadius([file]).largestFile?.filename).toBe(filename)
  })

  it('is in the spread and counts as a source file', () => {
    const { spread, tests } = getBlastRadius([file])

    expect(spread.modules).toHaveLength(1)
    expect(tests).toMatchObject({ sourceFiles: 1, testFiles: 0 })
  })

  it('is scanned by the code rules and may be sent', () => {
    expect(getRuleIds(file)).toContain(RULE_IDS.CRYPTO_ALGO)
    expect(isSendableFile(filename)).toBe(true)
    expect(fileLeftOutReason(filename, new Set())).toBeUndefined()
  })

  it('has a source file type, not config', () => {
    expect(getFileType(filename)).toBe('backend')
  })
})

describe('the rules that still look at test code', () => {
  it('R03 finds a token in a fixture', () => {
    const fixture: ChangedFile = {
      ...getHashFile('src/__fixtures__/keys.ts'),
      patch: `@@ -0,0 +1 @@\n+const github_token = "${MOCK_SECRETS.ghp}";`,
    }

    expect(getRuleIds(fixture)).toContain(RULE_IDS.SECRET)
  })
})

// R05 (test files removed) is retired: it judged by path only, so a moved or split test was
// flagged too. The removed file is still listed, with no severity.
const getRemovedFile = (filename: string): ChangedFile => ({
  filename,
  status: 'removed',
  additions: 0,
  deletions: 12,
  patch: '',
})

describe('a removed test or fixture file', () => {
  it.each([
    'src/users.test.ts',
    'src/__tests__/users.ts',
    'src/__fixtures__/users.ts',
    'tests/test_users.py',
    'src/__fixtures__/users.json',
  ])('gives no finding and one Files to look at entry for %s', (filename) => {
    const analysis = analyzeDiff([getRemovedFile(filename)])

    expect(analysis.aggregate.findings).toEqual([])
    expect(analysis.filesToReview).toEqual([{ filename, kind: 'tests' }])
  })
})
