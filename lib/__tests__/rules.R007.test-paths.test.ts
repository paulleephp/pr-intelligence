/**
 * R007 in test and fixture paths (S7.2-T24, the user, 2026-12-25): only the value rules run, which
 * know a secret by its format, with no placeholder-word skip. Names with a quoted value and the
 * apiKey, password and ssh scans report nothing there. Outside test paths nothing changes.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { FAKE, file, secretFindings } from './fixtures/rules'

const TEST_FILE = 'src/__tests__/client.test.ts'
const FIXTURE_FILE = 'src/fixtures/keys.ts'

const VALUES: [string, string][] = [
  ['a private key header', `const k = "${FAKE.privateKey('RSA ')}";`],
  ['an AKIA access key', `const k = "${FAKE.awsAccessKey}";`],
  ['an ASIA session key', `const k = "${FAKE.awsSessionKey}";`],
  ['a ghp_ token', `const t = "${FAKE.ghp}";`],
  ['a github_pat_ token', `const t = "${FAKE.githubPat}";`],
  ['a Slack token', `const t = "${FAKE.slackBot}";`],
  ['a live Stripe key', `const k = "${FAKE.stripeLive}";`],
  ['a live Stripe restricted key', `const k = "${'rk_' + 'live_'}abcdefghijklmnop1234";`],
  ['a JWT', `const t = "${FAKE.jwt}";`],
]

describe('R007 value rules in test paths', () => {
  it.each(VALUES)('report %s in a test file', (_, line) => {
    expect(secretFindings(line, TEST_FILE)).toHaveLength(1)
  })

  it.each(VALUES)('report %s in a fixture file', (_, line) => {
    expect(secretFindings(line, FIXTURE_FILE)).toHaveLength(1)
  })

  it.each([
    ['mock', `const mockToken = "${FAKE.ghp}";`],
    ['test', `const token = "${FAKE.ghp}"; const test = 1;`],
    ['example', `const exampleKey = "${FAKE.awsAccessKey}";`],
  ])('report a real format on a line with "%s"', (_, line) => {
    expect(secretFindings(line, FIXTURE_FILE)).toHaveLength(1)
  })

  it('report nothing for a token inside a comment', () => {
    expect(secretFindings(`// const t = "${FAKE.ghp}";`, TEST_FILE)).toEqual([])
  })
})

describe('R007 name rules and other scans in test paths', () => {
  it.each([
    ['a password', "password: 'hunter2'"],
    ['an api key', 'const apiKey = "a1b2c3d4e5f6";'],
    ['a client secret', 'client_secret = "abcd1234"'],
    ['an ssh key name', 'const ssh_key = "abcd1234";'],
  ])('skip %s in a test file, flag it in src/', (_, line) => {
    expect(secretFindings(line, TEST_FILE)).toEqual([])
    expect(secretFindings(line, 'src/config.ts')).toHaveLength(1)
  })

  // "test" before a digit counts as the placeholder word, so this is skipped in src/ as well.
  it("skip password: 'test1234' in a test file and in src/", () => {
    expect(secretFindings("password: 'test1234'", TEST_FILE)).toEqual([])
    expect(secretFindings("password: 'test1234'", 'src/config.ts')).toEqual([])
  })

  it('give no findings at all for a dummy-filled test file', () => {
    const patch = [
      '@@ -0,0 +1,3 @@',
      "+const password = 'hunter2';",
      '+const api_key = "a1b2c3d4e5f6";',
      '+const ssh_private_key = "abcd1234";',
    ].join('\n')

    expect(analyzeDiff([file({ filename: TEST_FILE, patch })]).aggregate.findings).toEqual([])
  })
})
