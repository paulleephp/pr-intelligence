/**
 * Finding names assigned a hard-coded value (S7-T23, lib/diff/util/assigned-names.ts with
 * ASSIGNED_NAME): what the R03 name rules check. A type alias isn't a secret. The rules:
 * rules.R03.name-data.test.ts. Since S8-C12 a name gives no R03 finding: these checks serve only
 * "Ask Claude"'s scan, so the tests here run them through findFirstTokenOrNameSecret
 * (getSecretsOutsideComments). "flags" means that scan finds it.
 */
import { describe, expect, it } from 'vitest'
import { findAssignedNames } from '@/lib/diff/util/assigned-names'
import { getSecretsOutsideComments } from './fixtures/rules'

const getVarNames = (line: string) => findAssignedNames(line).map(({ name }) => name)

describe('findAssignedNames', () => {
  it('finds the name, lowercased, and the value with its opening quote', () => {
    expect(findAssignedNames(`const GH_TOKEN = "abcd1234";`)).toEqual([
      { name: 'gh_token', value: `"abcd1234"` },
    ])
  })

  it.each([
    [`const password = "hunter2xyz";`, ['password']],
    [`  api_key: "abcd1234efgh",`, ['api_key']],
    ['config.api.key = `abcd1234`', ['config.api.key']],
    // The type is found as a name too; no rule looks for a type name, so it's harmless.
    [`const token: string = "abcd1234";`, ['token', 'string']],
    [`opts.secret ??= "abcd1234"`, ['opts.secret']],
    [`{ "client_secret": "abcd1234" }`, ['client_secret']],
  ])('finds the assigned name in %s', (line, expected) => {
    expect(getVarNames(line)).toEqual(expected)
  })

  it('finds every pair on a line', () => {
    expect(getVarNames(`const a_key = "abcd1234", b_secret = "efgh5678";`)).toEqual([
      'a_key',
      'b_secret',
    ])
  })

  it('finds a name written inside a value too', () => {
    expect(getVarNames(`const note = "set password = 'hunter2xyz' later";`)).toContain('password')
  })

  it.each([
    'const password = getPassword();',
    'const password = process.env.PASSWORD;',
    `const password = "";`,
    `const password = "abc";`,
    `if (password == "hunter2xyz") {`,
  ])('finds nothing without a hard-coded value: %s', (line) => {
    expect(getVarNames(line)).toEqual([])
  })

  describe('type aliases', () => {
    it.each([
      `type Secret = "abcd1234" | "efgh5678";`,
      `export type ApiKey = "abcd1234";`,
      `type  Token = "abcd1234";`,
      `TYPE Password = "hunter2xyz";`,
    ])('skips %s', (line) => {
      expect(getVarNames(line)).toEqual([])
    })

    it.each([
      [`const subtype = "abcd1234";`, 'subtype'],
      [`const typed_password = "hunter2xyz";`, 'typed_password'],
      [`mytype password = "hunter2xyz";`, 'password'],
    ])('still finds a name that only looks like one: %s', (line, name) => {
      expect(getVarNames(line)).toEqual([name])
    })
  })
})

describe('R03 on whole lines (S7-T23)', () => {
  const ruleNames = (line: string) =>
    getSecretsOutsideComments(line).map((finding) =>
      finding.message.replace('Potential secret detected: ', ''),
    )

  it.each([
    [`const slack_bot_token = "abcd1234";`, 'SLACK_TOKEN'],
    [`const slackBotToken = "abcd1234";`, 'SLACK_TOKEN'],
    [`const github.token = "abcd1234";`, 'GITHUB_TOKEN'],
    [`const client_secret = "abcd1234";`, 'GENERIC_SECRET'],
  ])('flags %s as %s', (line, rule) => {
    expect(ruleNames(line)).toEqual([rule])
  })

  it.each([
    `type SlackBotToken = "abcd1234";`,
    `type GithubToken = "abcd1234" | "efgh5678";`,
    `export type Password = "hunter2xyz";`,
  ])(`doesn't flag a type alias: %s`, (line) => {
    expect(getSecretsOutsideComments(line)).toEqual([])
  })

  it(`doesn't flag slack_b.x_token as a Slack token`, () => {
    expect(ruleNames(`const slack_b.x_token = "abcd1234";`)).not.toContain('SLACK_TOKEN')
  })
})
