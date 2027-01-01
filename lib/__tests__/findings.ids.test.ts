/**
 * `id` on findings through analyzeDiff (S4-T4, SPRINT4.md "Line numbers and stable IDs on
 * findings"): <ruleId>:<filename>:<line>, or <ruleId>:<filename> without a line. Ids are on
 * aggregate.findings only. Sprint 5 matches AI verdicts back to findings by id, so they must be
 * stable and distinct. How lines are found is in findings.lines.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { getCategoryReport } from '@/lib/diff/categorize'
import { getCodeReport } from '@/lib/diff/code'
import { analyzeDiff } from '@/lib/diff/core'
import { getSecretsReport } from '@/lib/diff/secret'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { patchLines } from './fixtures/diff'
import { file, MOCK_SECRETS } from './fixtures/rules'

/** A token on line 2, then three secret-sounding names: one R03 finding, the token's (S8-C12). */
const TOKEN_AND_NAMES = file({
  filename: 'src/config.ts',
  patch: patchLines(
    '@@ -1,2 +1,6 @@',
    ` import { env } from './env';`,
    `+const github_token = "${MOCK_SECRETS.ghp}";`,
    `+const api_key = "abcd1234efgh5678";`,
    `+const db_password = "hunter2";`,
    `+const ssh_private_key = "abcd1234efgh5678";`,
    ' export {};',
  ),
})

const MIXED: ChangedFile[] = [
  TOKEN_AND_NAMES,
  file({
    filename: 'src/api.ts',
    patch: patchLines(
      '@@ -1 +1,6 @@',
      ' x',
      '+@Public()', // R02: an opened route
      '+const d = md5(input);', // R06
      '+const hash = await bcrypt.hash(pw, 10);', // R07
      '+window.location.href = next;', // R09
      '+eval(code);', // R10
    ),
  }),
  file({ filename: 'src/auth/session.ts' }), // R01
  file({ filename: 'src/security/policy.ts' }), // R08
]

const idsOf = (...files: ChangedFile[]) => analyzeDiff(files).aggregate.findings.map((f) => f.id)

describe('finding ids', () => {
  // Decided 2026-11-24 (PR #21): R03 ids have lines. Since S8-C12 R03 runs the token formats only,
  // so a file has one R03 finding, at the token's line; the three name-only lines give none.
  it(`gives a file's one R03 finding the line of its token`, () => {
    expect(idsOf(TOKEN_AND_NAMES)).toEqual(['R03:src/config.ts:2'])
  })

  it(`builds every id from the finding's rule, file and line`, () => {
    const { findings } = analyzeDiff(MIXED).aggregate

    expect(findings.map((f) => f.ruleId).sort()).toEqual([
      'R01',
      'R02',
      'R03',
      'R06',
      'R07',
      'R08',
      'R09',
      'R10',
    ])
    for (const { id, ruleId, filename, line } of findings) {
      expect(id).toBe(
        line === undefined ? `${ruleId}:${filename}` : `${ruleId}:${filename}:${line}`,
      )
    }
  })

  it('gives every finding in a PR its own id', () => {
    const ids = idsOf(...MIXED)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives the same ids for the same PR every time', () => {
    expect(idsOf(...MIXED)).toEqual(idsOf(...MIXED))
  })

  // Decided 2026-11-24 (PR #21): ids live on aggregate.findings only, the list the UI reads. The
  // per-file reports left the response in S7.2-T5 but still feed aggregate, built as analyzeDiff does.
  it('puts ids only on aggregate.findings; the per-file reports keep line but no id', () => {
    // Every finding field of each report, lists included (R02's since S7.2-T15), so a field
    // added later is checked too.
    const findingFields = (report: object) =>
      Object.values(report)
        .flat()
        .filter((v): v is Pattern => typeof v === 'object' && v !== null && 'ruleId' in v)
    const perFile = MIXED.flatMap(({ filename, status, patch }) => {
      const category = getCategoryReport({ filename, status }).category
      if (!patch) return category

      const hunks = parsePatch(patch)
      return [
        ...category,
        ...findingFields(getSecretsReport({ hunks, filename })),
        ...findingFields(getCodeReport({ hunks, filename })),
      ]
    })

    const rulesWithLines = new Set(perFile.filter((p) => p.line !== undefined).map((p) => p.ruleId))

    expect([...rulesWithLines].sort()).toEqual(['R02', 'R03', 'R06', 'R07', 'R09', 'R10'])
    for (const pattern of perFile) {
      expect(pattern).not.toHaveProperty('id')
    }
  })
})
