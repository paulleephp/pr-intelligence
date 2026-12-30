/**
 * scripts/ai-eval/r007/scan.ts (S8-C4): in a test file, a token format is the value half, which
 * R03 reports; a secret-sounding name is the name half, which R03 skips in every file since S8-C12. Each
 * matching line is listed, and files outside test paths, or not JS/TS, aren't scanned.
 */
import { describe, expect, it } from 'vitest'
import { FAKE as FAKE_SECRETS } from '@/lib/__tests__/fixtures/rules'
import { buildReport, ruleName } from '../report'
import { countScanned, isScannedTestFile, scanPrs } from '../scan'

const patch = (...lines: string[]) =>
  `@@ -0,0 +1,${lines.length} @@\n${lines.map((l) => `+${l}`).join('\n')}`

const pr = (filename: string, ...lines: string[]) => ({
  source: 'sample',
  pr: 'o/r#1',
  files: [{ filename, patch: patch(...lines) }],
})

const TEST_FILE = 'src/__tests__/client.test.ts'

describe('isScannedTestFile', () => {
  it.each([
    [TEST_FILE, true],
    ['src/client.ts', false],
    ['test/fixtures/keys.json', false],
  ])('%s → %s', (filename, scanned) => {
    expect(isScannedTestFile({ filename, patch: patch('x') })).toBe(scanned)
  })

  it('skips a file with no patch', () => {
    expect(isScannedTestFile({ filename: TEST_FILE })).toBe(false)
  })
})

describe('scanPrs', () => {
  it('lists a token format as the value half', () => {
    const [finding] = scanPrs([pr(TEST_FILE, `const key = "${FAKE_SECRETS.awsAccessKey}";`)])
    expect(finding).toMatchObject({ half: 'value', line: 1, key: `o/r#1#${TEST_FILE}:1` })
    expect(ruleName(finding.message)).toBe('AWS_ACCESS_KEY')
  })

  it('lists a secret-sounding name as the name half', () => {
    const [finding] = scanPrs([pr(TEST_FILE, 'const github_token = "abcd1234";')])
    expect(finding).toMatchObject({ half: 'name' })
    expect(ruleName(finding.message)).toBe('GITHUB_TOKEN')
  })

  it('lists every matching line, not only the first', () => {
    const lines = [`a = "${FAKE_SECRETS.ghp}";`, 'x = 1;', `b = "${FAKE_SECRETS.jwt}";`]
    expect(scanPrs([pr(TEST_FILE, ...lines)]).map((f) => f.line)).toEqual([1, 3])
  })

  it('does not scan files outside test paths', () => {
    expect(scanPrs([pr('src/client.ts', `const t = "${FAKE_SECRETS.ghp}";`)])).toEqual([])
  })

  it('counts the scanned test files and their added lines', () => {
    const prs = [pr(TEST_FILE, 'a', 'b'), pr('src/a.ts', 'c')]
    expect(countScanned(prs)).toEqual({ prs: 2, prsWithTests: 1, testFiles: 1, addedLines: 2 })
  })
})

describe('buildReport', () => {
  const prs = [pr(TEST_FILE, `a = "${FAKE_SECRETS.ghp}";`, 'const github_token = "abcd1234";')]
  const findings = scanPrs(prs)

  it('counts each half and rule by label, unlabelled included', () => {
    const labels = [
      { key: findings[0].key, label: 'clearly-fake' as const, labeller: 'boba' as const },
    ]
    expect(buildReport(countScanned(prs), findings, labels)).toMatchObject({
      halves: {
        value: { GITHUB_TOKEN: { 'clearly-fake': 1 } },
        name: { GITHUB_TOKEN: { unlabelled: 1 } },
      },
      labellers: { boba: 1 },
    })
  })
})
