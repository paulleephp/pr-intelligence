/**
 * R001 - authentication files modified (path rule, AUTH_PATHS in lib/diff/regex/paths.ts).
 * An auth word must start a path segment, a route group or a camelCase word, and end at "/",
 * ".", "_", "-", ")", a digit, a camelCase capital or the end of the path, so "auth/" and
 * "login.tsx" match but "author/" doesn't. Matching ignores case. Route groups, camelCase
 * mid-name and sign-in/sign-up (S7-T39): rules.R001.mid-name.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { getCategoryReport } from '@/lib/diff/categorize'
import { analyzeDiff } from '@/lib/diff/core'
import { file, pathRuleIds, ruleIds } from './fixtures/rules'

const AUTH_WORDS = [
  'auth',
  'authn',
  'authz',
  'authentication',
  'authorization',
  'oauth',
  'sso',
  'login',
  'logout',
  'session',
  'sessions',
  'permission',
  'permissions',
  'access-control',
  'rbac',
]

describe('R001 - authentication files modified', () => {
  it.each(AUTH_WORDS)('flags a file in a %s/ folder', (word) => {
    expect(ruleIds(`src/${word}/handler.ts`, 'modified')).toContain('R001')
  })

  it.each(AUTH_WORDS)('flags a file named %s', (word) => {
    expect(ruleIds(`src/${word}.ts`, 'modified')).toContain('R001')
  })

  it.each([
    'src/login-form.tsx',
    'src/session_store.ts',
    'auth/index.ts',
    'packages/api/src/oauth/callback.ts',
    'SRC/Auth/Login.TS',
  ])('flags %s', (filename) => {
    expect(ruleIds(filename, 'modified')).toContain('R001')
  })

  it.each([
    'src/author/profile.ts',
    'src/authority.ts',
    'docs/dossier.md',
    'src/assessor.ts',
    'src/catalog.ts',
  ])("doesn't flag %s, where the auth word isn't a whole segment", (filename) => {
    expect(ruleIds(filename, 'modified')).not.toContain('R001')
  })

  it.each(['added', 'modified', 'renamed', 'changed', 'removed', 'deleted'] as const)(
    'flags a %s file',
    (status) => {
      expect(ruleIds('src/auth/login.ts', status)).toContain('R001')
    },
  )

  it.each(['copied', 'unchanged'] as const)("doesn't flag a %s file", (status) => {
    expect(ruleIds('src/auth/login.ts', status)).not.toContain('R001')
  })

  it('reports one low finding with the original filename, however many segments match', () => {
    expect(
      getCategoryReport({ filename: 'SRC/Auth/Login.ts', status: 'modified' }).category,
    ).toEqual([
      {
        ruleId: 'R001',
        severity: 'low',
        filename: 'SRC/Auth/Login.ts',
        message: 'Potential auth change detected',
      },
    ])
  })

  it('flags a file GitHub sent no patch for', () => {
    expect(pathRuleIds('src/auth/legacy.ts', 'removed')).toEqual(['R001'])
  })

  // Non-JS/TS files get no R001 (S7-T22): rules.js-ts-scope.test.ts.
  it("reaches the PR's findings through analyzeDiff", () => {
    const { aggregate } = analyzeDiff([file({ filename: 'config/sso/saml.ts' })])

    expect(aggregate.findings.map((p) => [p.ruleId, p.filename])).toEqual([
      ['R001', 'config/sso/saml.ts'],
    ])
    expect(aggregate.overallSeverity).toBe('low')
  })
})

// Decided 2026-11-25 (SPRINT4.md "Rule matching gaps", S4-T9): a digit after the keyword also
// ends it, and so does an uppercase letter that follows a lowercase one (camelCase, PR #29).
// A lowercase letter doesn't.
describe('R001 - keyword boundaries (S4-T9)', () => {
  // Regression (S4-T9, PR #29): not flagged while paths were lowercased before matching.
  it.each([
    'src/AuthProvider.tsx',
    'src/components/LoginForm.tsx',
    'src/PermissionGuard.ts',
    'src/sessionStore.ts',
    'src/permissionsTable.ts',
    'oauth2/callback.ts',
    'login2.ts',
    'src/sso2/saml.ts',
  ])('flags %s', (filename) => {
    expect(ruleIds(filename, 'modified')).toContain('R001')
  })

  it.each([
    'src/author.ts',
    'authority/index.ts',
    'src/Author.ts',
    'src/Authority/index.ts',
    'src/Sessionless.ts',
  ])("still doesn't flag %s, where a lowercase letter follows the keyword", (filename) => {
    expect(ruleIds(filename, 'modified')).not.toContain('R001')
  })

  // Decided in PR #29: only camelCase splits a word, so all-caps names aren't split.
  it.each(['AUTHORS', 'AUTHORS.md'])(
    "doesn't flag %s, where uppercase follows uppercase",
    (filename) => {
      expect(ruleIds(filename, 'modified')).not.toContain('R001')
    },
  )

  // Known limitations (KNOWN-LIMITATIONS, PR #29): an acronym followed by a word isn't split, and
  // the keyword is "access-control", not "AccessControl". A keyword mid-name (useAuth.ts) is
  // flagged since S7-T39: rules.R001.mid-name.test.ts.
  it.each(['src/SSOConfig.ts', 'src/AccessControl.ts'])(
    "doesn't flag %s (known limitation)",
    (filename) => {
      expect(ruleIds(filename, 'modified')).not.toContain('R001')
    },
  )
})
