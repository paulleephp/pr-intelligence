/**
 * Builders and test data shared by the rule tests (rules.<RULE_ID>.test.ts).
 */
import { getCategoryReport } from '@/lib/diff/categorize'
import { getCodeReport } from '@/lib/diff/code'
import { analyzeDiff } from '@/lib/diff/core'
import { findFirstTokenOrNameSecret } from '@/lib/diff/secret'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { PRFileStatus } from '@/lib/types/diff/file'
import type { ChangedFile } from '@/lib/types/pr/metadata'

/** A ChangedFile with defaults: modified, one added line `x`. */
export const file = (
  overrides: Pick<ChangedFile, 'filename'> & Partial<ChangedFile>,
): ChangedFile => ({
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -1 +1 @@\n+x',
  ...overrides,
})

/** Rule IDs from the path rules alone (getCategoryReport) for a filename and status. */
export const ruleIds = (filename: string, status: PRFileStatus) =>
  getCategoryReport({ filename, status }).category.map((p) => p.ruleId)

/** Rule IDs through analyzeDiff for a file GitHub sent no patch for (deleted / binary). */
export const pathRuleIds = (filename: string, status: ChangedFile['status']) =>
  analyzeDiff([
    file({ filename, status, additions: 0, deletions: 10, patch: '' }),
  ]).aggregate.findings.map((p) => p.ruleId)

/** Rule IDs through analyzeDiff for one file, so the JS/TS-only gate for code-pattern rules applies. */
export const analyzedRuleIds = (filename: string, patch: string) =>
  analyzeDiff([file({ filename, patch })]).aggregate.findings.map((p) => p.ruleId)

/**
 * getCodeReport for one hunk's lines, without its "@@" header. It calls the report directly, so
 * the JS/TS-only gate in analyzeDiff doesn't apply (see rules.js-ts-scope.test.ts for that).
 */
export const getCodeReportForPatch = (hunkLines: string, filename = 'src/a.ts') => {
  const patch = `@@ -1 +1 @@\n${hunkLines}`
  const hunks = parsePatch(patch)

  return getCodeReport({ hunks, filename })
}

/** R02's findings for one patch: every removed check, then every changed one (S7.2-T15). */
export const authChecks = (patch: string, filename?: string) =>
  getCodeReportForPatch(patch, filename).authPatterns

/** R02's first finding for one patch, for a patch with a single check. */
export const authCheck = (patch: string, filename?: string) => authChecks(patch, filename)[0]

/** Rule IDs of the line-based code findings (R02, R06, R07, R09, R10, R11–R17) for one patch. */
export const codeRuleIds = (patch: string, filename?: string) => {
  const r = getCodeReportForPatch(patch, filename)
  return [
    ...r.authPatterns,
    r.passwordHashingPatterns,
    r.cryptoAlgoPatterns,
    r.unsafeNavigation,
    r.dangerousCodeCalls,
    r.fixedOAuthState,
    r.tlsChecksOff,
    r.sqlFromStrings,
    r.unverifiedJwt,
    r.failOpenCatch,
    r.weakRandomSecret,
    r.openCors,
  ]
    .filter((p) => p !== null)
    .map((p) => p.ruleId)
}

/** JS source with `#{` for `${`, so template literals can be written as plain test strings. */
export const js = (source: string) => source.replaceAll('#{', '${')

/**
 * Token-shaped fake secrets for R03, from the reviewer's probe (rows 1-11) and follow-up list
 * (issues 2-4), 2026-11-22. They're assembled at runtime so GitHub push protection doesn't block
 * pushes of the test files.
 */
export const MOCK_SECRETS = {
  awsAccessKey: 'AKIA' + 'Z7Q2M4N8P3R6T1W5', // AKIA + 16 chars (20 total)
  awsSessionKey: 'ASIA' + 'Z7Q2M4N8P3R6T1W5',
  awsSecret: 'wJalrXUtnFEMI/K7MDENG/' + 'bPxRfiCYzzzzKEY',
  ghp: 'ghp_' + 'abcdefghijklmnopqrstuvwxyz0123',
  githubPat: 'github_pat_' + '11ABCDEFG0123456789_abcdefghijklmnop',
  slackBot: 'xoxb-' + '1234567890-abcdefghij',
  stripeLive: 'sk_' + 'live_' + 'abcdefghijklmnop1234',
  // Header {"alg":"HS256","typ":"JWT"}, payload {"sub":"1234567890"}, made-up signature.
  jwt: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' + '.eyJzdWIiOiIxMjM0NTY3ODkwIn0.c2lnbmF0dXJl',
  // biome-ignore lint/style/useTemplate: kept split so secret scanners don't see a key header in this file.
  privateKey: (kind: string) => `-----BEGIN ${kind}PRIVATE` + ' KEY-----',
}

/** R03 findings through analyzeDiff for one added line. */
export const getSecretFindings = (line: string, filename = 'src/a.ts') =>
  analyzeDiff([file({ filename, patch: `@@ -0,0 +1 @@\n+${line}` })]).aggregate.findings.filter(
    (p) => p.ruleId === RULE_IDS.SECRET,
  )

/**
 * What every secret check finds on one added line: a token format, as R03 reports, or a
 * secret-sounding name, which since S8-C12 is no R03 finding (findFirstTokenOrNameSecret). Comment
 * lines are skipped; "Ask Claude"'s own scan (hasAnySecret) reads them too. A list, like
 * getSecretFindings: empty, or the first check's match.
 */
export const getSecretsOutsideComments = (line: string, filename = 'src/a.ts') => {
  const found = findFirstTokenOrNameSecret(parsePatch(`@@ -0,0 +1 @@\n+${line}`), filename)
  return found ? [found] : []
}

/** Fixture folders (fixture/ or fixtures/, anywhere) count as test paths (decision 2026-11-22). */
export const FIXTURE_PATHS = [
  'src/fixture/keys.ts',
  'src/fixtures/github.json',
  'fixtures/tokens.ts',
  'packages/api/fixtures/keys.ts',
]
