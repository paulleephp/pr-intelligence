/**
 * R03 - secrets: what the checks deliberately skip. Lines with a low-risk word (LOW_RISK_LINE:
 * test, mock, demo, example, todo, fixme) outside a trailing comment: a filter of the name checks,
 * which since S8-C12 serve only "Ask Claude"'s scan (findFirstTokenOrNameSecret); token formats
 * ignore it. And R03 in test paths. Code: lib/diff/secret.ts. The rest of R03 is in
 * rules.R03.*.test.ts.
 */
import { describe, expect, it } from 'vitest'
import {
  codeRuleIds,
  FIXTURE_PATHS,
  getSecretFindings,
  getSecretsOutsideComments,
  FAKE as MOCK_SECRETS,
} from './fixtures/rules'

const { ghp } = MOCK_SECRETS

describe('R03 - low-risk line filter (test / mock / demo / example / todo / fixme)', () => {
  describe('only whole words count, not substrings', () => {
    it.each([
      [`latestToken (contains 'test')`, `const latestToken = { github_token: 'abcd1234' }`],
      [`contestApiKey (contains 'test')`, `const contestApiKey = "abc123def456";`],
      [`attestation_api_key (contains 'test')`, `attestation_api_key = "abc123def456"`],
      [`demographics_password (contains 'demo')`, `demographics_password = "hunter2"`],
    ])('still flags %s', (_, line) => {
      expect(getSecretsOutsideComments(line)).toHaveLength(1)
    })
  })

  describe('placeholder values are still skipped', () => {
    it.each([
      [`password = "test"`],
      [`api_key = "example"`],
      [`github_token = "mock"`],
      ['db_password: demo'],
      [`mock_api_key = "abc123"`],
    ])('skips %s', (line) => {
      expect(getSecretsOutsideComments(line)).toEqual([])
    })
  })

  // The filter only looks at the code before a trailing comment (lib/diff/util/strip-comment.ts).
  it.each([`password = "hunter2" // TODO rotate`, `api_key = "a1b2c3d4e5f6" // FIXME move to env`])(
    'flags a real secret with a low-risk word only in a comment: %s',
    (line) => {
      expect(getSecretsOutsideComments(line)).toHaveLength(1)
    },
  )
})

describe('R03 - low-risk filter and trailing comments', () => {
  it('still skips a line that is entirely a comment', () => {
    expect(getSecretsOutsideComments(`// TODO: client_secret = "abcd1234"`)).toEqual([])
  })

  it('still skips a low-risk word in the code part', () => {
    expect(
      getSecretsOutsideComments(`const mock_secret = "abcd1234"; // real one is in vault`),
    ).toEqual([])
  })

  it('flags a secret whose only low-risk word is in a trailing comment', () => {
    expect(getSecretsOutsideComments(`client_secret = "abcd1234" // test fixture`)).toHaveLength(1)
  })

  it('does not mistake a quoted // for a comment', () => {
    expect(getSecretsOutsideComments(`api_key = "abc //123def" // demo`)).toHaveLength(1)
  })
})

// Decisions: fixture folders (fixture/ or fixtures/, anywhere) count as test paths (2026-11-22).
// In a test path only the value rules run, which know a secret by its format: a dummy under a
// secret-sounding name is skipped, a real token format is reported (the user, 2026-12-25,
// S7.2-T24). The value rules there: rules.R03.test-paths.test.ts.
const TEST_PATHS = [
  'src/__tests__/client.test.ts',
  'test/fixtures.ts',
  'tests/helpers/keys.ts',
  'e2e/login.ts',
  'src/api.test.ts',
  'src/api.spec.tsx',
  ...FIXTURE_PATHS.filter((path) => path.endsWith('.ts')),
]

describe('R03 - test paths', () => {
  it.each(TEST_PATHS)('reports a token format in %s', (filename) => {
    expect(getSecretFindings(`const t = "${ghp}";`, filename)).toHaveLength(1)
  })

  it.each(TEST_PATHS)('skips a name with a quoted value in %s', (filename) => {
    expect(getSecretFindings(`const github_token = "abcd1234";`, filename)).toEqual([])
  })

  // A "test" comment doesn't hide a secret, but a test path does.
  it.each(['src/__tests__/client.test.ts', 'src/fixtures/keys.ts'])(
    `does not report client_secret = "…" // test fixture in %s`,
    (filename) => {
      expect(getSecretFindings(`client_secret = "abcd1234" // test fixture`, filename)).toEqual([])
    },
  )

  // S8-C12: a name is no R03 finding anywhere; "Ask Claude" still holds the line back.
  it(`doesn't report the same 'test fixture' line outside a test path either`, () => {
    const line = `client_secret = "abcd1234" // test fixture`

    expect(getSecretFindings(line, 'src/config.ts')).toEqual([])
    expect(getSecretsOutsideComments(line, 'src/config.ts')).toHaveLength(1)
  })

  // Fixtures also count as tests for file type and R05 (shared TEST_PATHS): see rules.R05.test.ts.

  it.each([
    'src/latest/config.ts',
    'src/contest.ts',
    'src/attestation/keys.ts',
    'src/testimonials.ts',
  ])(`still reports secrets in a non-test path that contains 'test': %s`, (filename) => {
    expect(getSecretFindings(`const t = "${ghp}";`, filename)).toHaveLength(1)
  })

  it('applies no other code rule in test files (S7.2-T24), but does elsewhere', () => {
    expect(codeRuleIds('+eval(userInput);', 'src/__tests__/a.test.ts')).toEqual([])
    expect(codeRuleIds('+eval(userInput);', 'src/a.ts')).toContain('R10')
  })

  it('gives no R11 (fixed OAuth state) in test or fixture files, but does elsewhere', () => {
    const line = `+'/a?client_id=x&state=one'`

    expect(codeRuleIds(line, 'src/__tests__/a.test.ts')).toEqual([])
    expect(codeRuleIds(line, 'src/fixtures/oauth.ts')).toEqual([])
    expect(codeRuleIds(line, 'src/a.ts')).toContain('R11')
  })
})
