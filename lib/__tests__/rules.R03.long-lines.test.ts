/**
 * R03 - long lines (P5, PR #45): every secret check reads only the first 300 characters of each
 * added line, so a secret that starts after character 300 isn't found (docs/KNOWN-LIMITATIONS.md).
 * A quoted value ends at its closing quote or at the end of the cut line. Code: lib/diff/secret.ts,
 * lib/diff/constants/secret/line-filters.ts (the 300-character cut) and literals.ts (quoted
 * values). The rest of R03 is in rules.R03.*.test.ts.
 * Since S8-C12 a name gives no R03 finding: these checks serve only "Ask Claude"'s scan, so the
 * tests here run them through detectAnySecret (getSecretsOutsideComments). "flags" means that scan finds it.
 */
import { describe, expect, it } from 'vitest'
import { detectAnySecret, getSecretsReport } from '@/lib/diff/secret'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { getSecretsOutsideComments, FAKE as MOCK_SECRETS } from './fixtures/rules'

/** [ruleId, severity, message] of each R03 finding for one added line. */
const found = (line: string, filename = 'src/a.ts') =>
  getSecretsOutsideComments(line, filename).map((p) => [p.ruleId, p.severity, p.message])

const finding = (message: string) => ['R03', 'critical', message]
const PASSWORD = 'Potential password detected: password'
const API_KEY = 'Potential API key detected: api_key'
const JWT =
  "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine."

/** 300 characters of code, so whatever comes after it starts past character 300. */
const PADDING = `const banner = "${'y'.repeat(282)}";`

/** A line of `length` characters ending in `password = "abcd`, the shortest value that counts. */
const passwordEndingAt = (length: number) => {
  const tail = '; const password = "abcd'
  return `const banner = "${'y'.repeat(length - tail.length - 17)}"${tail}`
}

describe('R03 - long lines (P5)', () => {
  // Regression (P5): the *_secret name rules backtracked quadratically on long dotted lines, about
  // 2 minutes for one 100 KB line. The bound is loose so a slow CI runner doesn't fail it. The time
  // is checked after each scan, so a regression fails on the first slow line.
  it('scans 8 KB and 100 KB lines of a.a.a… and password.password.… in under 1 s in total', () => {
    const lines = [8_000, 100_000].flatMap((size) =>
      ['a.', 'password.'].map((unit) => unit.repeat(size / unit.length)),
    )
    const start = performance.now()

    // The name rules run only in "Ask Claude"'s scan since S8-C12 (detectAnySecret).
    for (const line of lines) {
      const hunks = parsePatch(`@@ -0,0 +1 @@\n+${line}`)
      getSecretsReport({ hunks, filename: 'src/a.ts' })
      detectAnySecret(hunks, 'src/a.ts', true)
      const elapsed = performance.now() - start
      expect(elapsed, `after ${line.length} chars`).toBeLessThan(1_000)
    }
  })

  describe('still flags a secret near the start of a line over 300 characters', () => {
    const serviceAccount = `{"type": "service_account", "project_id": "acme-prod", "private_key": "${MOCK_SECRETS.privateKey('')}\\nMIIEv${'A'.repeat(1_600)}\\n", "client_email": "deploy@acme-prod.iam.gserviceaccount.com"}`
    const longJwt = MOCK_SECRETS.jwt + 'x'.repeat(400)

    it.each([
      [
        'a private key header in service-account JSON',
        'src/service-account.ts',
        `const serviceAccount = '${serviceAccount}'`,
        'Potential secret detected: PRIVATE_KEY',
      ],
      ['a 400-character quoted api_key', 'src/a.ts', `api_key = "${'k'.repeat(400)}"`, API_KEY],
      [
        'a 400-character quoted DB_PASSWORD',
        'src/a.ts',
        `export const DB_PASSWORD = "${'k'.repeat(400)}"`,
        PASSWORD,
      ],
      ['a long JWT named token', 'src/a.ts', `const s = { token: "${longJwt}" };`, JWT],
    ])('flags %s in %s', (_, filename, line, message) => {
      expect(line.length).toBeGreaterThan(300)
      expect(found(line, filename)).toEqual([finding(message)])
    })
  })

  const SECRETS = [
    [
      'a GitHub token',
      `const t = "${MOCK_SECRETS.ghp}";`,
      'Potential secret detected: GITHUB_TOKEN',
    ],
    [
      'an AWS key',
      `const k = "${MOCK_SECRETS.awsAccessKey}";`,
      'Potential secret detected: AWS_ACCESS_KEY',
    ],
    ['a JWT', `const t = "${MOCK_SECRETS.jwt}";`, JWT],
    ['a password', 'const password = "hunter2xyz";', PASSWORD],
  ]

  it.each(SECRETS)("doesn't flag %s that starts after character 300: %s", (_, secret) => {
    expect(found(`${PADDING} ${secret}`)).toEqual([])
  })

  it.each(SECRETS)('flags %s before the same 300 characters: %s', (_, secret, message) => {
    expect(found(`${secret} ${PADDING}`)).toEqual([finding(message)])
  })

  it('checks up to and including character 300', () => {
    expect(PADDING).toHaveLength(300)
    expect(passwordEndingAt(300)).toHaveLength(300)
    expect(found(passwordEndingAt(300))).toEqual([finding(PASSWORD)])
    expect(found(passwordEndingAt(301))).toEqual([])
  })
})

// Decided in P5 (user): a cut value has no closing quote, so a quoted value may also end at the end
// of the line. The 4-character minimum stays.
describe('R03 - a quoted value may end at the end of the line (P5)', () => {
  // Accepted by the user ("human review finds it easily"): e.g. the first line of a multi-line
  // template literal.
  it('flags an unclosed quote: const password = "abcdefg', () => {
    expect(found('const password = "abcdefg')).toEqual([finding(PASSWORD)])
  })

  it.each([['{ email: "", password: "" }'], ['const password = "abc']])(
    "doesn't flag %s, a value under 4 characters",
    (line) => {
      expect(found(line)).toEqual([])
    },
  )
})
