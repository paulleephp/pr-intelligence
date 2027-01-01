import { describe, expect, it } from 'vitest'
import { getCategoryReport } from '@/lib/diff/categorize'
import { analyzeDiff } from '@/lib/diff/core'
import { isBinaryFile } from '@/lib/diff/util/is-binary'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { MOCK_SECRETS } from './fixtures/rules'

const { ghp } = MOCK_SECRETS

const file = (filename: string, patch: string, status: ChangedFile['status'] = 'modified') => ({
  filename,
  status,
  additions: 1,
  deletions: 0,
  patch,
})

describe('aggregateData', () => {
  it('returns zeroed severity counts and null overall severity when nothing is detected', () => {
    const { aggregate } = analyzeDiff([file('src/Button.tsx', '@@ -1 +1 @@\n+const x = 1;')])

    expect(aggregate.severityCounts).toEqual({ low: 0, medium: 0, high: 0, critical: 0 })
    expect(aggregate.fileSeverityCounts).toEqual({ low: 0, medium: 0, high: 0, critical: 0 })
    expect(aggregate.findings).toEqual([])
    expect(aggregate.totalFindings).toBe(0)
    expect(aggregate.overallSeverity).toBeNull()
  })

  it('includes code findings with severity in findings and severityCounts', () => {
    const { aggregate } = analyzeDiff([
      file('src/hash.ts', '@@ -1 +1 @@\n+const digest = md5(input);'),
    ])

    expect(aggregate.findings).toHaveLength(1)
    expect(aggregate.findings[0]).toMatchObject({
      ruleId: 'R06',
      severity: 'high',
      filename: 'src/hash.ts',
      evidence: 'const digest = md5(input);',
    })
    expect(aggregate.severityCounts.high).toBe(1)
  })

  it('counts each finding exactly once', () => {
    const { aggregate } = analyzeDiff([
      file('src/auth/session.ts', '@@ -1 +1 @@\n+export const maxAgeSeconds = 3600;'),
    ])

    expect(aggregate.totalFindings).toBe(1)
    expect(aggregate.ruleCounts).toEqual([
      { ruleId: 'R01', condition: 'Authentication files modified', severity: 'low', count: 1 },
    ])
  })

  it('assigns each file its highest severity and the PR the overall highest', () => {
    const { aggregate } = analyzeDiff([
      file('src/auth/login.ts', '@@ -1 +1 @@\n+const k = sha1(pw);'),
      file('src/auth/session.ts', '@@ -1 +1 @@\n+export const maxAgeSeconds = 3600;'),
      file('src/config.ts', `@@ -1 +1 @@\n+const github_token = "${ghp}";`),
    ])

    expect(aggregate.fileSeverity).toEqual({
      'src/auth/login.ts': 'high',
      'src/auth/session.ts': 'low',
      'src/config.ts': 'critical',
    })
    expect(aggregate.fileSeverityCounts).toEqual({ low: 1, medium: 0, high: 1, critical: 1 })
    expect(aggregate.overallSeverity).toBe('critical')
  })

  it('sorts rule counts by severity, then count', () => {
    const { aggregate } = analyzeDiff([
      file('src/auth/a.ts', '@@ -1 +1 @@\n+a'),
      file('src/auth/b.ts', '@@ -1 +1 @@\n+b'),
      file('src/x.ts', '@@ -1 +1 @@\n+md5(x)'),
    ])

    const ruleIds = aggregate.ruleCounts.map((r) => r.ruleId)
    expect(ruleIds).toEqual(['R06', 'R01'])
    expect(aggregate.ruleCounts[1].count).toBe(2)
  })
})

describe('detector rule IDs', () => {
  // R05 (test files removed) is retired: it judged by path only, so moved or split tests were
  // flagged too.
  it('flags no removed file by its path alone, test or source', () => {
    const removedTest = getCategoryReport({
      filename: 'src/__tests__/a.test.ts',
      status: 'removed',
    })
    const removedSource = getCategoryReport({ filename: 'src/util.ts', status: 'removed' })

    expect(removedTest.category).toEqual([])
    expect(removedSource.category).toEqual([])
  })

  it('flags security paths as R08 and keeps the original filename', () => {
    const report = getCategoryReport({ filename: 'src/Security/Policy.ts', status: 'modified' })

    expect(report.category).toEqual([
      expect.objectContaining({ ruleId: 'R08', filename: 'src/Security/Policy.ts' }),
    ])
  })

  it('matches root-level auth paths', () => {
    const report = getCategoryReport({ filename: 'auth/session.ts', status: 'modified' })

    expect(report.category.map((p) => p.ruleId)).toContain('R01')
  })

  it('does not flag substrings of words as weak crypto', () => {
    const { aggregate } = analyzeDiff([
      file('src/a.ts', `@@ -1,2 +1,2 @@\n+describe('product design', () => {});`),
    ])

    expect(aggregate.findings).toEqual([])
  })

  it('scans remaining lines after a low-risk line for secrets', () => {
    const { aggregate } = analyzeDiff([
      file('src/a.ts', `@@ -1,2 +1,2 @@\n+// TODO cleanup\n+const github_token = "${ghp}";`),
    ])

    expect(aggregate.findings.map((p) => p.ruleId)).toContain('R03')
  })
})

describe('isBinaryFile', () => {
  it('treats multi-line text patches with tabs and unicode as text', () => {
    expect(isBinaryFile(`@@ -1,2 +1,2 @@\n-\tconst a = 1;\n+\tconst a = "héllo ✓";`)).toBe(false)
  })

  it('treats missing patches, git binary markers and null bytes as binary', () => {
    expect(isBinaryFile(undefined)).toBe(true)
    expect(isBinaryFile('')).toBe(true)
    expect(isBinaryFile('Binary files a/logo.png and b/logo.png differ')).toBe(true)
    expect(isBinaryFile('abc\0def')).toBe(true)
  })
})
