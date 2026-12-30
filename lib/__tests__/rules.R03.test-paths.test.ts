/**
 * R03 in test and fixture paths: the value rules know a secret by its format, with no
 * placeholder-word skip, and report it there as anywhere (S7.2-T24). Since S8-C12 the name checks
 * report nothing in any file, so a test path is no different from src/.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import {
  file,
  getSecretFindings,
  getSecretsOutsideComments,
  FAKE as MOCK_SECRETS,
} from './fixtures/rules'

const TEST_FILE = 'src/__tests__/client.test.ts'
const FIXTURE_FILE = 'src/fixtures/keys.ts'

const VALUES: [string, string][] = [
  ['a private key header', `const k = "${MOCK_SECRETS.privateKey('RSA ')}";`],
  ['an AKIA access key', `const k = "${MOCK_SECRETS.awsAccessKey}";`],
  ['an ASIA session key', `const k = "${MOCK_SECRETS.awsSessionKey}";`],
  ['a ghp_ token', `const t = "${MOCK_SECRETS.ghp}";`],
  ['a github_pat_ token', `const t = "${MOCK_SECRETS.githubPat}";`],
  ['a Slack token', `const t = "${MOCK_SECRETS.slackBot}";`],
  ['a live Stripe key', `const k = "${MOCK_SECRETS.stripeLive}";`],
  ['a live Stripe restricted key', `const k = "${'rk_' + 'live_'}abcdefghijklmnop1234";`],
  ['a JWT', `const t = "${MOCK_SECRETS.jwt}";`],
]

describe('R03 value rules in test paths', () => {
  it.each(VALUES)('report %s in a test file', (_, line) => {
    expect(getSecretFindings(line, TEST_FILE)).toHaveLength(1)
  })

  it.each(VALUES)('report %s in a fixture file', (_, line) => {
    expect(getSecretFindings(line, FIXTURE_FILE)).toHaveLength(1)
  })

  it.each([
    ['mock', `const mockToken = "${MOCK_SECRETS.ghp}";`],
    ['test', `const token = "${MOCK_SECRETS.ghp}"; const test = 1;`],
    ['example', `const exampleKey = "${MOCK_SECRETS.awsAccessKey}";`],
  ])(`report a real format on a line with "%s"`, (_, line) => {
    expect(getSecretFindings(line, FIXTURE_FILE)).toHaveLength(1)
  })

  it('report nothing for a token inside a comment', () => {
    expect(getSecretFindings(`// const t = "${MOCK_SECRETS.ghp}";`, TEST_FILE)).toEqual([])
  })
})

describe('R03 name checks in test paths and src/', () => {
  // The name checks still match these: "Ask Claude" holds them back (detectAnySecret).
  it.each([
    ['a password', `password: 'hunter2'`],
    ['an api key', `const apiKey = "a1b2c3d4e5f6";`],
    ['a client secret', `client_secret = "abcd1234"`],
    ['an ssh key name', `const ssh_key = "abcd1234";`],
  ])('report %s nowhere, in a test file or in src/ (S8-C12)', (_, line) => {
    expect(getSecretFindings(line, TEST_FILE)).toEqual([])
    expect(getSecretFindings(line, 'src/config.ts')).toEqual([])
    expect(getSecretsOutsideComments(line, 'src/config.ts')).toHaveLength(1)
  })

  // "test" before a digit counts as the placeholder word, so this is skipped in src/ as well.
  it(`skip password: 'test1234' in a test file and in src/`, () => {
    expect(getSecretFindings(`password: 'test1234'`, TEST_FILE)).toEqual([])
    expect(getSecretFindings(`password: 'test1234'`, 'src/config.ts')).toEqual([])
  })

  it('give no findings at all for a dummy-filled test file', () => {
    const patch = [
      '@@ -0,0 +1,3 @@',
      `+const password = 'hunter2';`,
      `+const api_key = "a1b2c3d4e5f6";`,
      `+const ssh_private_key = "abcd1234";`,
    ].join('\n')

    expect(analyzeDiff([file({ filename: TEST_FILE, patch })]).aggregate.findings).toEqual([])
  })
})
