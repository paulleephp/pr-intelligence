/**
 * Retired rules. R006 (CI/CD workflow modified) and R011 (infrastructure changes) were removed in
 * P19 (user, 2026-12-03). R003, R004, R005, R009 and R018 were removed in S7-T22 (user,
 * 2026-12-11: only JS/TS is scanned). The files they flagged go on the files-to-review list, with
 * no severity (files-to-review.test.ts). Their Affected Areas: areas.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { RISK_RULES } from '@/lib/diff/util/risk-scoring'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { file, MOCK_SECRETS } from './fixtures/rules'

const { awsAccessKey } = MOCK_SECRETS

const RETIRED = ['R003', 'R004', 'R005', 'R006', 'R009', 'R011', 'R017', 'R018']

/** Findings and the files-to-review kinds for one file. */
const analyse = (changed: ChangedFile) => {
  const { aggregate, filesToReview } = analyzeDiff([changed])
  return { findings: aggregate.findings, kinds: filesToReview.map((f) => f.kind) }
}

const added = (filename: string, line: string) =>
  file({ filename, patch: `@@ -1 +1,2 @@\n x\n+${line}` })

const noContent = { additions: 0, deletions: 0, patch: '' }

describe('retired rules', () => {
  it.each(RETIRED)('leaves %s out of the rule table', (ruleId) => {
    expect(Object.keys(RISK_RULES)).not.toContain(ruleId)
  })

  // [rule, the change it used to flag, the files-to-review kind it gets now]
  it.each([
    ['R003', file({ filename: 'db/migrations/001_init.sql', status: 'added' }), 'migration'],
    ['R004', file({ filename: 'db/migrations/001_init.sql', status: 'removed' }), 'migration'],
    ['R005', added('package.json', `    "zod": "^3.22.0",`), 'dependencies'],
    ['R006', added('.github/workflows/ci.yml', '      - run: npm test'), 'ci'],
    ['R009', added('Dockerfile', 'ENV NODE_ENV=production'), 'config'],
    ['R009', added('config/app.yml', 'NODE_ENV: production'), null],
    ['R011', added('main.tf', `resource "aws_s3_bucket" "logs" {}`), 'infrastructure'],
    ['R011', added('k8s/app.yaml', '  replicas: 2'), 'infrastructure'],
    ['R018', file({ filename: 'scripts/deploy.sh', ...noContent }), 'script'],
  ] as const)('gives no finding for a change %s flagged, only a note', (_, changed, kind) => {
    expect(analyse(changed)).toEqual({ findings: [], kinds: kind ? [kind] : [] })
  })

  // R03 no longer scans CI and infrastructure files either (S7-T22).
  it.each([
    ['.github/workflows/ci.yml', `          AWS_ACCESS_KEY_ID: ${awsAccessKey}`],
    ['docker-compose.yml', `      AWS_ACCESS_KEY_ID: ${awsAccessKey}`],
    ['infra/prod.tfvars', `access_key = "${awsAccessKey}"`],
    ['Dockerfile', `ENV AWS_ACCESS_KEY_ID=${awsAccessKey}`],
  ])('gives an AWS key added to %s no finding', (filename, line) => {
    expect(analyse(added(filename, line)).findings).toEqual([])
  })
})
