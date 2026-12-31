import { BINARY_PATCH, changedFile, prFiles } from './diff'

/**
 * Gives R03 and R10 findings (with evidence), a path-rule finding, every unscanned reason, and
 * files to review with and without their optional fields.
 */
export const ANALYSIS_FILES = [
  prFiles.tokenAdded,
  prFiles.nonAsciiName,
  changedFile({ filename: 'assets/logo.png', patch: BINARY_PATCH }),
  changedFile({ filename: 'src/__tests__/a.test.ts', status: 'removed', deletions: 3 }),
  changedFile({ filename: 'db/migrations/002.sql', additions: 1, patch: '@@ -0,0 +1 @@\n+x' }),
  changedFile({ filename: 'scripts/deploy.sh' }),
]
