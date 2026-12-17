import type { SampleAnalysis } from '@/types/ui/report'

// Made-up PRs for the landing page's sample (D9). The counts come from invented PRs run
// through the real analyzeDiff, so they add up: findings per level total the findings, and
// files per level plus the Not scanned ones total the changed files. Recounted for S7-T22
// (R003 and R005 retired; migrations and package.json aren't JS or TS, so Not scanned) and
// S7-T25 (R001 low). No real repository, person or company.
export const SAMPLES: readonly SampleAnalysis[] = [
  {
    // 8 files, 3 findings: R015; R001 on two files. Not scanned: a migration, package.json.
    kind: 'findings',
    title: 'Add password reset by email',
    dotLabel: 'High risk',
    overallSeverity: 'high',
    severityCounts: { critical: 0, high: 1, medium: 0, low: 2 },
    filesBySeverity: { critical: 0, high: 1, medium: 0, low: 2, none: 3 },
    unscanned: [
      { filename: 'db/migrations/0012_password_reset_tokens.sql', reason: 'not-js-ts' },
      { filename: 'package.json', reason: 'not-js-ts' },
    ],
  },
  {
    // 9 files, 3 findings: R007 in a TS file; R012 and R015. Not scanned: a migration,
    // package.json.
    kind: 'findings',
    title: 'Add checkout payments',
    dotLabel: 'Critical risk',
    overallSeverity: 'critical',
    severityCounts: { critical: 1, high: 2, medium: 0, low: 0 },
    filesBySeverity: { critical: 1, high: 2, medium: 0, low: 0, none: 4 },
    unscanned: [
      { filename: 'db/migrations/0019_payments.sql', reason: 'not-js-ts' },
      { filename: 'package.json', reason: 'not-js-ts' },
    ],
  },
  {
    kind: 'no-findings',
    title: 'Fix typos on the help page',
    dotLabel: 'No risks',
    filesChanged: 3,
    linesChanged: 7,
  },
]
