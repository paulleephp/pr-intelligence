/**
 * R03 - secrets: what counts as a secret (token values, private key headers) and the one finding
 * per file. Since S8-C12 only a token format is an R03 finding; a well-known name with another
 * value is caught by the name checks "Ask Claude" keeps (detectAnySecret). Code:
 * lib/diff/secret.ts and lib/diff/constants/secret/rules.ts. The rest of R03 is in
 * rules.R03.*.test.ts; the formats added in S8-C12 in rules.R03.new-formats.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { getSecretsReport } from '@/lib/diff/secret'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import {
  file,
  getSecretFindings,
  getSecretsOutsideComments,
  FAKE as MOCK_SECRETS,
} from './fixtures/rules'

// S8-C12: R03 runs the token formats only, so a file has at most one R03 finding and the
// name-check fields of the report stay empty. Before, each kind of check could add one.
describe('R03 - one finding per file', () => {
  const report = (patch: string) =>
    getSecretsReport({ hunks: parsePatch(`@@ -1 +1 @@\n${patch}`), filename: 'src/a.ts' })

  it('reports the first token, and leaves the name-check fields empty', () => {
    const r = report(`+const db_password = "hunter2xyz";\n+const t = "${MOCK_SECRETS.ghp}";`)

    expect(r.secret).toMatchObject({ ruleId: 'R03', severity: 'critical', line: 2 })
    expect([r.apiKey, r.password, r.ssh]).toEqual([null, null, null])
  })

  it('reports nothing for secret-sounding names alone', () => {
    const r = report(`+const github_token = "abcd1234";\n+const db_password = "hunter2xyz";`)

    expect([r.secret, r.apiKey, r.password, r.ssh]).toEqual([null, null, null, null])
  })

  it('counts one finding for one token line in the aggregate', () => {
    const patch = `@@ -1 +1 @@\n+const github_token = "${MOCK_SECRETS.ghp}";`
    const { aggregate } = analyzeDiff([file({ filename: 'src/config.ts', patch })])

    expect(aggregate.totalFindings).toBe(1)
    expect(aggregate.severityCounts.critical).toBe(1)
  })
})

describe('R03 - secret formats', () => {
  describe('well-known variable names', () => {
    it.each([
      ['SLACK_BOT_TOKEN', `const SLACK_BOT_TOKEN = "${MOCK_SECRETS.slackBot}"`, 'SLACK_TOKEN'],
      [
        'STRIPE_SECRET_KEY',
        `const STRIPE_SECRET_KEY = "${MOCK_SECRETS.stripeLive}"`,
        'STRIPE_SECRET',
      ],
    ])('flags %s holding a token', (_, line, name) => {
      const findings = getSecretFindings(line, 'src/config.ts')

      expect(findings).toHaveLength(1)
      expect(findings[0]).toMatchObject({
        severity: 'critical',
        message: expect.stringContaining(name),
      })
    })

    // Only the name says these are secrets: no R03 finding, but "Ask Claude" holds them back.
    it.each([
      [
        'AWS_SECRET_ACCESS_KEY',
        `const AWS_SECRET_ACCESS_KEY = "${MOCK_SECRETS.awsSecret}"`,
        'AWS_SECRET',
      ],
      [
        'AWS_ACCESS_KEY_ID with a 19-character value',
        `const AWS_ACCESS_KEY_ID = "AKIAIOSFODNN7XAMPL3"`,
        'AWS_ACCESS_KEY',
      ],
      ['JWT_SECRET_KEY', `const JWT_SECRET_KEY = "s3cr3tvalue"`, 'JWT_SECRET'],
      [
        'github_token inside an object literal',
        `const latestToken = { github_token: 'ghp_abc' }`,
        'GITHUB_TOKEN',
      ],
    ])(`doesn't flag %s, which only its name gives away`, (_, line, name) => {
      expect(getSecretFindings(line, 'src/config.ts')).toEqual([])
      expect(getSecretsOutsideComments(line, 'src/config.ts')[0]?.message).toContain(name)
    })
  })

  describe('token values with no telltale variable name', () => {
    it.each([
      ['AWS access key (AKIA)', MOCK_SECRETS.awsAccessKey, 'AWS_ACCESS_KEY'],
      ['AWS temporary key (ASIA)', MOCK_SECRETS.awsSessionKey, 'AWS_ACCESS_KEY'],
      ['GitHub classic token (ghp_)', MOCK_SECRETS.ghp, 'GITHUB_TOKEN'],
      ['GitHub fine-grained token (github_pat_)', MOCK_SECRETS.githubPat, 'GITHUB_TOKEN'],
      ['Slack bot token (xoxb-)', MOCK_SECRETS.slackBot, 'SLACK_TOKEN'],
      ['Stripe live key (sk_live_)', MOCK_SECRETS.stripeLive, 'STRIPE_SECRET'],
    ])('flags a bare %s', (_, value, name) => {
      const findings = getSecretFindings(`const k = "${value}";`)

      expect(findings).toHaveLength(1)
      expect(findings[0].message).toContain(name)
    })

    it('does not flag an AKIA string that is too short to be an AWS key', () => {
      expect(getSecretFindings(`const k = "AKIAIOSFODNN7XAMPL3";`)).toEqual([])
    })

    it('flags a token value even on a line with a low-risk word', () => {
      expect(getSecretFindings(`const testToken = "${MOCK_SECRETS.ghp}"; // test`)).toHaveLength(1)
    })
  })

  // P5 (PR #45): `token` isn't a keyword (it would match csrfToken, tokenizer, nextPageToken), so a
  // JWT is found by its value: its header and payload both start with eyJ. It stays critical: the
  // app doesn't decode it to tell a public key, such as a Supabase anon key, from a secret.
  describe('JWTs (P5)', () => {
    const JWT = [
      'critical',
      `JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine.`,
    ]
    const found = (line: string, filename = 'src/a.ts') =>
      getSecretFindings(line, filename).map((p) => [p.severity, p.message])

    it.each([
      ['src/a.ts', `token = "${MOCK_SECRETS.jwt}";`],
      ['src/a.ts', `const csrfToken = "${MOCK_SECRETS.jwt}";`],
      ['src/config.js', `  access_token: '${MOCK_SECRETS.jwt}',`],
    ])('flags a JWT under any name in %s: %s', (filename, line) => {
      expect(found(line, filename)).toEqual([JWT])
    })

    it.each([
      ['a header with no payload', `const header = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";`],
      ['a payload under 10 characters after eyJ', `const t = "eyJhbGciOiJIUzI1.eyJzdWIi";`],
    ])(`doesn't flag %s: %s`, (_, line) => {
      expect(found(line)).toEqual([])
    })
  })

  describe('private key headers', () => {
    it.each(['RSA ', '', 'EC ', 'OPENSSH ', 'DSA ', 'ENCRYPTED '])(
      'flags -----BEGIN %sPRIVATE KEY-----',
      (kind) => {
        // The header line inside a template literal, as in a key pasted into a JS/TS file.
        const findings = getSecretFindings(
          `const key = \`${MOCK_SECRETS.privateKey(kind)}`,
          'src/key.ts',
        )

        expect(findings).toHaveLength(1)
        expect(findings[0].message).toContain('PRIVATE_KEY')
      },
    )

    it('does not flag a public key header', () => {
      expect(getSecretFindings('const key = `-----BEGIN PUBLIC KEY-----', 'src/key.ts')).toEqual([])
    })
  })
})
