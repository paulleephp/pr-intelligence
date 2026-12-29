/**
 * R03 - secrets: UI text under a secret-sounding name isn't a secret (S8-C9). The name rules skip
 * a quoted value of two or more words, and a name whose last word is a UI word (UI_NAME_ENDINGS).
 * The token formats still run on every name. Code: lib/diff/util/ui-text.ts and findNameMatch in
 * lib/diff/secret.ts. "Ask Claude" skips neither: llm.secret-scan.test.ts. The rest of R03 is in
 * rules.R03.*.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { SECRET_SCAN_LINE_LIMIT } from '@/lib/diff/constants/secret/line-filters'
import { UI_NAME_ENDINGS } from '@/lib/diff/constants/secret/ui-text'
import { FAKE, secretFindings } from './fixtures/rules'

const messagesOf = (line: string) => secretFindings(line).map((finding) => finding.message)

describe('R03 - a value of two or more words is UI text', () => {
  it.each([
    ["PASSWORD_TOO_SHORT = 'Password must be at least 8 characters'"],
    ["const password = 'Your password'"],
    ['apiKey: "Enter your API key",'],
    ['const ssh_key = "Paste your key"'],
    ["client_secret = 'Client secret'"],
    ['github_token = "Your GitHub token"'],
    ['const password = `Your password`'],
  ])('skips %s', (line) => {
    expect(secretFindings(line)).toEqual([])
  })

  // MULTI_WORD needs a space between two non-space characters.
  it.each([
    ['spaces around one word', 'const password = " hunter2xyz "'],
    ['one word', "const password = 'S3cr3t!Pass'"],
  ])('still flags %s: %s', (_, line) => {
    expect(secretFindings(line)).toHaveLength(1)
  })

  // A value cut at the scan limit has no closing quote; its words still count.
  it('skips a sentence longer than the scan limit', () => {
    const sentence = 'Password must '.repeat(SECRET_SCAN_LINE_LIMIT / 10)

    expect(secretFindings(`const password = '${sentence}'`)).toEqual([])
  })
})

describe('R03 - a name ending in a UI word is UI text', () => {
  // One-word values, so only the name decides.
  it.each(UI_NAME_ENDINGS)('skips password_%s = "abcd1234"', (ending) => {
    expect(secretFindings(`password_${ending} = "abcd1234"`)).toEqual([])
  })

  it.each([
    ['camelCase', "passwordLabel: 'Password'"],
    ['SCREAMING_SNAKE', "PASSWORD_REQUIRED = 'Required'"],
    ['snake_case', "api_key_hint = 'abcd1234'"],
    ['a dotted name', "api_key.hint = 'abcd1234'"],
    ['a camelCase validation ending', "passwordTooShort = 'Short!'"],
    ['the ssh rule', "sshKeyPlaceholder = 'abcd1234efgh'"],
    ['a named rule', "GITHUB_TOKEN_DESCRIPTION = 'abcd1234'"],
    ['the catch-all *_secret rule', "client_secret_label = 'Secret'"],
  ])('skips %s: %s', (_, line) => {
    expect(secretFindings(line)).toEqual([])
  })

  it.each([
    ["const password = 'hunter2xyz'"],
    ["apiKey = 'abcd1234efgh5678'"],
    ["JWT_SECRET = 'abcd1234'"],
    ["const dbPassword = 'S3cr3t!Pass'"],
  ])('still flags a name without a UI ending: %s', (line) => {
    expect(secretFindings(line)).toHaveLength(1)
  })

  // Only the whole last word counts.
  it.each([
    ['a UI word earlier in the name', "label_password = 'abcd1234'"],
    ['a UI word that is not last', "password_title_case = 'abcd1234'"],
    ['subtitle, not title', "password_subtitle = 'abcd1234'"],
    ['context, not text', "api_key_context = 'abcd1234'"],
    ['errors, not error', "password_errors = 'abcd1234'"],
  ])('still flags %s: %s', (_, line) => {
    expect(secretFindings(line)).toHaveLength(1)
  })
})

describe('R03 - token formats still match under UI text', () => {
  it.each([
    ['a UI name', `const apiKeyMessage = '${FAKE.stripeLive}'`],
    ['a UI name and a sentence', `passwordHint = 'Try ${FAKE.ghp} here'`],
    ['a sentence', `const github_token = 'Your token is ${FAKE.ghp}'`],
    ['the catch-all name', `CLIENT_SECRET_LABEL = '${FAKE.awsAccessKey}'`],
  ])('flags a token under %s', (_, line) => {
    expect(secretFindings(line)).toHaveLength(1)
  })
})

// banh-mi's review of #288.
describe('R03 - lines with several names', () => {
  it("skips CLIENT_SECRET_LABEL = 'Client secret'", () => {
    expect(secretFindings("CLIENT_SECRET_LABEL = 'Client secret'")).toEqual([])
  })

  it('flags a real secret beside UI text on one line', () => {
    const line = "const client_secret_label = 'Your secret', client_secret = 'abcd1234'"

    expect(messagesOf(line)).toEqual(['Potential secret detected: GENERIC_SECRET'])
  })

  it('flags a real password beside a password label on one line', () => {
    const line = "const passwordLabel = 'Password', password = 'hunter2xyz'"

    expect(secretFindings(line)).toHaveLength(1)
  })

  it('skips a line where every name holds UI text', () => {
    const line = "const passwordLabel = 'Password', passwordHint = 'At least 8'"

    expect(secretFindings(line)).toEqual([])
  })
})
