/**
 * app/components/_lib/areas.ts: buildAffectedAreas groups files under the area their findings map
 * to (AREA_BY_RULE). Inputs go through the real engine (buildAnalysis), so each row also checks
 * that its file really produces the rule it stands for.
 */
import { describe, expect, it } from 'vitest'
import { RISK_RULES } from '@/lib/diff/util/risk-scoring'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { RiskRuleId } from '@/lib/types/diff/rule'
import type { ChangedFile, PRAnalysisResponse } from '@/lib/types/pr/metadata'
import { AREA_BY_RULE, buildAffectedAreas } from '../_lib/areas'
import { UNKNOWN_STATUS } from '../_lib/file-display'
import { buildAnalysis, FILES, UNSCANNED } from './report-fixtures'

const file = (filename: string, overrides: Partial<ChangedFile> = {}): ChangedFile => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -1 +1 @@\n+x',
  ...overrides,
})

const areasOf = (files: ChangedFile[]) => buildAffectedAreas(buildAnalysis(files))
const ruleIdsOf = (files: ChangedFile[]) =>
  buildAnalysis(files).analysis.aggregate.findings.map((f) => f.ruleId)
const withFindings = (response: PRAnalysisResponse, findings: Pattern[]): PRAnalysisResponse => ({
  ...response,
  analysis: { ...response.analysis, aggregate: { ...response.analysis.aggregate, findings } },
})

/**
 * One file per area rule, each producing only that area rule. Expected severities come from
 * RISK_RULES: the rule tests pin each rule's severity, and these check it reaches the area list.
 */
const MAPPING: [RiskRuleId, string, string, ChangedFile][] = [
  ['R01', 'auth', 'Auth', file('src/auth/login.ts')],
  [
    'R05',
    'tests',
    'Tests',
    file('src/__tests__/format.test.ts', {
      status: 'removed',
      additions: 0,
      deletions: 12,
      patch: '',
    }),
  ],
  ['R08', 'security', 'Security', file('src/security/policy.ts')],
]

// R02, R03, R06, R07, R09 and R10 have no area yet. Their mapping was taken back out on
// 2026-11-24 until the orchestrator settles the wording and scope, so they have no rows here.
describe('buildAffectedAreas', () => {
  it.each(MAPPING)('maps %s to %s', (ruleId, area, label, changed) => {
    expect(ruleIdsOf([changed])).toContain(ruleId)
    expect(areasOf([changed])).toEqual([
      {
        area,
        label,
        files: [
          {
            filename: changed.filename,
            status: changed.status,
            severity: RISK_RULES[ruleId].severity,
          },
        ],
      },
    ])
  })

  it('has a row above for every rule in AREA_BY_RULE', () => {
    expect(MAPPING.map(([ruleId]) => ruleId).sort()).toEqual(Object.keys(AREA_BY_RULE).sort())
  })

  it('lists a file under every area it has a finding for', () => {
    const removedTest = file('src/auth/__tests__/session.test.ts', {
      status: 'removed',
      additions: 0,
      deletions: 12,
      patch: '',
    }) // R01 + R05

    expect(
      areasOf([removedTest]).map(({ area, files }) => [area, files.map((f) => f.filename)]),
    ).toEqual([
      ['auth', ['src/auth/__tests__/session.test.ts']],
      ['tests', ['src/auth/__tests__/session.test.ts']],
    ])
  })

  // Each area has one path rule, which fires once per file, so the second finding is added by hand.
  it('lists a file once in an area, even when two of its findings map there', () => {
    const analysis = buildAnalysis([FILES.low]) // R01
    const { findings } = analysis.analysis.aggregate

    expect(buildAffectedAreas(withFindings(analysis, [...findings, ...findings]))).toEqual([
      expect.objectContaining({ area: 'auth', files: [expect.any(Object)] }),
    ])
  })

  // Changed 2026-11-24 (14ea6e0): a file's severity in an area comes from that area's findings
  // only. Before, every area showed the file's overall severity.
  // R01 and R08 are both low since S7-T25, so the removed test file (R05, medium) shows it.
  it("lists a file in two areas, each with that area's severity", () => {
    const removedTest = file('src/auth/__tests__/session.test.ts', {
      status: 'removed',
      additions: 0,
      deletions: 12,
      patch: '',
    }) // R01 low + R05 medium

    expect(
      areasOf([removedTest]).map(({ area, files }) => [area, files.map((f) => f.severity)]),
    ).toEqual([
      ['auth', ['low']],
      ['tests', ['medium']],
    ])
  })

  it("leaves findings from rules outside the area out of the file's severity there", () => {
    const authHash = file('src/auth/hash.ts', { patch: '@@ -1 +1 @@\n+const d = md5(input);' }) // R01 low + R06 high

    expect(areasOf([authHash]).find((group) => group.area === 'auth')?.files).toEqual([
      { filename: 'src/auth/hash.ts', status: 'modified', severity: 'low' },
    ])
  })

  // No area has two rules with different severities since R003/R004 were retired (S7-T22), so the
  // engine can't produce this. The lower finding is added by hand.
  it.each(['before', 'after'])(
    'keeps the highest severity when a lower finding in the same area comes %s it',
    (position) => {
      const analysis = buildAnalysis([UNSCANNED.deletedSecurity]) // R08 low
      const lower: Pattern = {
        ruleId: 'R08',
        severity: 'low',
        filename: UNSCANNED.deletedSecurity.filename,
        message: 'Made-up lower finding',
      }
      // R08 gives low since S7-T25, so the engine's finding is raised to medium to stay higher.
      const findings = analysis.analysis.aggregate.findings.map((f) => ({
        ...f,
        severity: 'medium' as const,
      }))

      expect(
        buildAffectedAreas(
          withFindings(
            analysis,
            position === 'before' ? [lower, ...findings] : [...findings, lower],
          ),
        )[0].files,
      ).toEqual([{ filename: 'src/security/legacy.ts', status: 'removed', severity: 'medium' }])
    },
  )

  it('shows status unknown for a finding on a file missing from changedFiles', () => {
    const analysis = { ...buildAnalysis([FILES.low]), changedFiles: [] }

    expect(buildAffectedAreas(analysis)[0].files[0].status).toBe(UNKNOWN_STATUS)
  })

  it('orders areas auth, tests, security', () => {
    const oneEach = MAPPING.map(([, , , changed]) => changed).reverse()

    expect(areasOf(oneEach).map((group) => group.area)).toEqual(['auth', 'tests', 'security'])
  })

  // One rule per area, so the high finding is added by hand.
  it('sorts the files in an area by severity, then by name', () => {
    const analysis = buildAnalysis([file('src/security/b.ts'), file('src/security/a.ts')]) // R08 low
    const high: Pattern = {
      ruleId: 'R08',
      severity: 'high',
      filename: 'src/security/z.ts',
      message: 'Made-up high finding',
    }
    const [security] = buildAffectedAreas(
      withFindings(analysis, [...analysis.analysis.aggregate.findings, high]),
    )

    expect(security.files.map((f) => [f.filename, f.severity])).toEqual([
      ['src/security/z.ts', 'high'],
      ['src/security/a.ts', 'low'],
      ['src/security/b.ts', 'low'],
    ])
  })

  it.each<[string, ChangedFile[]]>([
    ['a PR with no files', []],
    ['only a finding from a rule with no area (R07)', [FILES.medium]],
    ['no findings at all', [FILES.clean, UNSCANNED.binary, UNSCANNED.noPatch]],
    [
      'only an unchanged file in an auth folder',
      [{ ...UNSCANNED.unchanged, filename: 'src/auth/same.ts' }],
    ],
  ])('returns no areas for %s', (_, files) => {
    expect(areasOf(files)).toEqual([])
  })

  // P19 (user, 2026-12-03): the CI/CD and Infrastructure areas went with R006 and R011. S7-T22
  // (user, 2026-12-11): Database and Configuration went with R003, R004 and R009, and non-JS/TS
  // files get no finding, so no area, even in an auth or security folder.
  it.each<[string, Partial<ChangedFile>]>([
    ['.github/workflows/ci.yml', {}],
    ['docker-compose.yml', {}],
    ['main.tf', {}],
    ['k8s/app.yaml', {}],
    ['db/migrations/002_users.sql', { status: 'added' }],
    ['db/migrations/001_init.sql', { status: 'removed', patch: '' }],
    ['Dockerfile', {}],
    ['tsconfig.json', {}],
    ['scripts/deploy.sh', { additions: 0, patch: '' }],
    ['config/auth.yaml', {}],
    ['config/security.yaml', {}],
    ['tests/test_login.py', { status: 'removed', patch: '' }],
  ])('returns no areas for a change to %s', (filename, overrides) => {
    const changed = file(filename, overrides)

    expect(ruleIdsOf([changed])).toEqual([])
    expect(areasOf([changed])).toEqual([])
  })
})
