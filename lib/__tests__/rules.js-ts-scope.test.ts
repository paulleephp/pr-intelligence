/**
 * Code-pattern rules (R002, R012, R013, R015, R016, R019–R025), and since S7-T22 every rule, only
 * run on JS/TS files (JS_TS_FILE_PATTERN).
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { BINARY_PATCH } from './fixtures/diff'
import { analyzedRuleIds, FAKE, file } from './fixtures/rules'

// Scope decision (2026-11-22): the code-pattern rules are written for JS/TS syntax, so analyzeDiff
// only runs them on JS/TS files. The gate is in analyzeDiff, so these go through it.
describe('code-pattern rules run on JS/TS files only', () => {
  const CODE_PATTERN_RULES = [
    'R002',
    'R012',
    'R013',
    'R015',
    'R016',
    'R019',
    'R020',
    'R021',
    'R022',
    'R023',
    'R024',
    'R025',
  ]
  const ONE_OF_EACH = [
    '@@ -1,1 +1,11 @@',
    '-if (!user.hasPermission(req)) {', // R002 (removed auth check)
    '+const h = md5(x);', // R012
    '+await bcrypt.hash(pw, 10);', // R013
    '+window.location.href = next;', // R015
    '+eval(x);', // R016
    "+const url = '/a?client_id=x&state=one';", // R019
    "+db.query('DELETE FROM t WHERE id = ' + id);", // R020
    '+opts.rejectUnauthorized = false;', // R021
    '+const claims = jwt.decode(token);', // R022
    '+const token = Math.random().toString(36);', // R023
    '+} catch (e) { return true }', // R024, with R002's check above
    '+app.use(cors({ origin: true, credentials: true }));', // R025
  ].join('\n')

  it('reports R016 for eval( in a .tsx file', () => {
    expect(analyzedRuleIds('src/App.tsx', '@@ -1 +1 @@\n+eval(x);')).toContain('R016')
  })

  it('does not report R016 for eval( in a .py file', () => {
    expect(analyzedRuleIds('app/a.py', '@@ -1 +1 @@\n+eval(x)')).not.toContain('R016')
  })

  it.each([
    'src/a.js',
    'src/a.jsx',
    'src/a.mjs',
    'src/a.cjs',
    'src/a.ts',
    'src/a.tsx',
    'src/a.mts',
    'src/a.cts',
    'types/global.d.ts',
    'src/App.TSX',
  ])('runs all twelve code-pattern rules on %s', (filename) => {
    expect(analyzedRuleIds(filename, ONE_OF_EACH)).toEqual(
      expect.arrayContaining(CODE_PATTERN_RULES),
    )
  })

  it.each([
    'app/a.py',
    'docs/guide.md',
    'README.md',
    'config/app.json',
    'src/a.ts.bak',
    'src/json.ts.txt',
  ])('runs none of them on %s', (filename) => {
    const ids = analyzedRuleIds(filename, ONE_OF_EACH)
    expect(ids.filter((id) => CODE_PATTERN_RULES.includes(id))).toEqual([])
  })
})

// S7-T22 (user, 2026-12-11): every rule is JS/TS only. Other files get no finding at all and are
// listed as not scanned, with the reason not-js-ts; some go on the files-to-review list
// (files-to-review.test.ts).
describe('every rule runs on JS/TS files only (S7-T22)', () => {
  const analysisOf = (
    filename: string,
    patch: string,
    status: ChangedFile['status'] = 'modified',
  ) => analyzeDiff([file({ filename, status, patch: `@@ -1 +1 @@\n${patch}` })])

  // Path rules, by a path that would match them in a JS/TS file.
  it.each([
    ['R001', 'config/sso/saml.xml', 'modified'],
    ['R001', 'templates/login.html', 'modified'],
    ['R001', 'src/auth/session.py', 'modified'],
    ['R010', 'src/fixtures/github.json', 'removed'],
    ['R010', 'tests/test_login.py', 'removed'],
    ['R014', 'config/security.yaml', 'modified'],
    ['R014', 'security/policy.md', 'modified'],
  ] as const)('gives no %s for %s', (_, filename, status) => {
    expect(analysisOf(filename, '+x', status).aggregate.findings).toEqual([])
  })

  // R007 lines that were flagged before S7-T22.
  it.each([
    ['.env', 'DB_PASSWORD=supersecret'],
    ['.env.production', `AWS_SECRET_ACCESS_KEY=${FAKE.awsSecret}`],
    ['.env', `AUTH_TOKEN=${FAKE.jwt}`],
    ['config/app.yml', '  password: hunter2xyz'],
    ['config/app.yml', `access_token: "${FAKE.jwt}"`],
    ['.github/workflows/ci.yml', `          GITHUB_TOKEN: ${FAKE.ghp}`],
    ['k8s/app.yaml', `        value: ${FAKE.awsAccessKey}`],
    ['deploy.sh', 'export DB_PASSWORD="hunter2xyz"'],
    ['config/app.json', '  "client_secret": "abcd1234",'],
    ['config/app.ini', 'password = hunter2xyz'],
    ['Dockerfile', `ENV AWS_ACCESS_KEY_ID=${FAKE.awsAccessKey}`],
    ['README.md', `* token: ${FAKE.ghp}`],
    ['keys/id.pem', FAKE.privateKey('RSA ')],
  ])('gives no R007 for %s: %s', (filename, line) => {
    expect(analysisOf(filename, `+${line}`).aggregate.findings).toEqual([])
  })

  // Token formats and quoted secrets are still found in JS/TS (rules.R007.formats.test.ts).
  it.each([
    ['src/a.ts', `const k = "${FAKE.ghp}";`],
    ['src/a.js', `const k = '${FAKE.awsAccessKey}';`],
    ['src/config.mjs', 'export const DB_PASSWORD = "supersecret";'],
  ])('still gives R007 for %s: %s', (filename, line) => {
    expect(analysisOf(filename, `+${line}`).aggregate.findings.map((p) => p.ruleId)).toEqual([
      'R007',
    ])
  })

  it.each(['.env', 'config/app.yml', 'deploy.sh', 'README.md', 'app/a.py', 'src/a.ts.bak'])(
    'lists %s as not scanned, with the reason not-js-ts, and gives it no findings',
    (filename) => {
      // eval( gives R016 in a JS/TS file.
      const analysis = analysisOf(filename, '+eval(x);')

      expect(analysis.unscannedFiles).toEqual([{ filename, reason: 'not-js-ts' }])
      expect(analysis.aggregate.findings).toEqual([])
    },
  )

  it('scans a JS/TS file and leaves it out of the unscanned files', () => {
    expect(analysisOf('src/a.ts', '+x').unscannedFiles).toEqual([])
  })

  // A binary or patch-less file keeps its old reason, JS/TS or not.
  it.each([
    ['assets/logo.png', BINARY_PATCH, 'binary'],
    ['config/app.yml', '', 'no-patch'],
    ['src/old.ts', '', 'no-patch'],
  ])('lists %s with the reason %s', (filename, patch, reason) => {
    const { unscannedFiles } = analyzeDiff([file({ filename, patch })])

    expect(unscannedFiles).toEqual([{ filename, reason }])
  })
})
