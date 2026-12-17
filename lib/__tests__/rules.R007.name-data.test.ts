/**
 * R007 name rules as data (S7-T23): each rule checks a name that ASSIGNED_NAME found assigned a
 * hard-coded value (lowercased, camelCase already split). Named rules read `.` as `_`; keyword
 * rules match the keyword as written; SSH keywords must end the name, and a public key isn't a
 * secret. Finding the names: assigned-names.test.ts. Whole lines: rules.R007.*.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { KEYWORD_RULES, SECRET_NAME_RULES } from '@/lib/diff/constants/secret/rules'
import type { NameRule } from '@/lib/types/diff/secret'

const VALUE = '"abcd1234efgh5678"'

const ruleNamed = (rules: readonly NameRule[], name: string) => {
  const rule = rules.find((r) => r.name === name)
  if (!rule) throw new Error(`no rule ${name}`)
  return rule
}

/** The first rule that matches the name, as findNameMatch picks it. */
const firstMatch = (rules: readonly NameRule[], name: string, value = VALUE) =>
  rules.find((rule) => rule.matches({ name, value }))?.name ?? null

describe('named rules (SECRET_NAME_RULES)', () => {
  it('has the eight named rules, the more specific first', () => {
    expect(SECRET_NAME_RULES.map((rule) => rule.name)).toEqual([
      'GITHUB_TOKEN',
      'AWS_SECRET',
      'AWS_ACCESS_KEY',
      'ENCRYPTION_KEY',
      'OAUTH_TOKEN',
      'STRIPE_SECRET',
      'SLACK_TOKEN',
      'JWT_SECRET',
    ])
  })

  it.each([
    [
      'GITHUB_TOKEN',
      ['github_token', 'gh_token', 'github.token', 'gh.token', 'my_github_token_v2'],
    ],
    ['AWS_SECRET', ['aws_secret', 'aws_secret_access_key', 'aws.secret', 'prod_aws_secret']],
    ['AWS_ACCESS_KEY', ['aws_access_key', 'aws_access_key_id', 'aws.access.key']],
    ['ENCRYPTION_KEY', ['encryption_key', 'db_encryption_key', 'encryption.key']],
    ['OAUTH_TOKEN', ['oauth_token', 'google_oauth_token', 'oauth.token']],
    ['STRIPE_SECRET', ['stripe_secret', 'stripe_api_key', 'stripe.secret', 'stripe.api.key']],
    [
      'SLACK_TOKEN',
      ['slack_token', 'slack_bot_token', 'slack_webhook_token', 'slack.bot.token', 'slack.token'],
    ],
    ['JWT_SECRET', ['jwt_secret', 'jwt.secret', 'app_jwt_secret']],
  ])('%s matches %o', (ruleName, names) => {
    for (const name of names) expect(firstMatch(SECRET_NAME_RULES, name), name).toBe(ruleName)
  })

  it.each([
    ['SLACK_TOKEN', 'slack_b.x_token'],
    ['SLACK_TOKEN', 'slacktoken'],
    ['SLACK_TOKEN', 'slack_bot'],
    ['GITHUB_TOKEN', 'github'],
    ['GITHUB_TOKEN', 'githubtoken'],
    ['AWS_SECRET', 'awssecret'],
    ['OAUTH_TOKEN', 'oauth'],
    ['STRIPE_SECRET', 'stripe_key'],
    ['JWT_SECRET', 'jwt'],
  ])("%s doesn't match %s", (ruleName, name) => {
    expect(ruleNamed(SECRET_NAME_RULES, ruleName).matches({ name, value: VALUE })).toBe(false)
  })

  it('names the finding after the first rule that matches', () => {
    expect(firstMatch(SECRET_NAME_RULES, 'github_token_aws_secret')).toBe('GITHUB_TOKEN')
  })

  it('leaves a name no named rule covers to the later rules', () => {
    expect(firstMatch(SECRET_NAME_RULES, 'client_secret')).toBeNull()
    expect(firstMatch(SECRET_NAME_RULES, 'password')).toBeNull()
  })
})

describe('keyword rules (KEYWORD_RULES)', () => {
  it.each([
    ['apiKey', 'api_key', 'api_key'],
    ['apiKey', 'config.api_key', 'api_key'],
    ['apiKey', 'config.api.key', 'api.key'],
    ['apiKey', 'apikey_prod', 'apikey'],
    ['apiKey', 'github.token', 'github.token'],
    ['password', 'db_password_prod', 'password'],
    ['password', 'database.password', 'password'],
    ['password', 'secret_key', 'secret_key'],
    ['password', 'secret.key', 'secret.key'],
  ] as const)('%s: %s matches the keyword %s', (type, name, keyword) => {
    expect(firstMatch(KEYWORD_RULES[type], name)).toBe(keyword)
  })

  it('matches a keyword as written: a `.` and an `_` are different', () => {
    expect(
      ruleNamed(KEYWORD_RULES.apiKey, 'api_key').matches({ name: 'api.key', value: VALUE }),
    ).toBe(false)
    expect(
      ruleNamed(KEYWORD_RULES.apiKey, 'api.key').matches({ name: 'api_key', value: VALUE }),
    ).toBe(false)
  })

  it.each([
    ['apiKey', 'api_url'],
    ['apiKey', 'key_api'],
    ['password', 'pass'],
    ['password', 'passwd'],
  ] as const)("%s: %s doesn't match", (type, name) => {
    expect(firstMatch(KEYWORD_RULES[type], name)).toBeNull()
  })
})

describe('SSH keyword rules', () => {
  const ssh = KEYWORD_RULES.ssh

  it.each([
    ['ssh_key', 'ssh_key'],
    ['deploy_ssh_key', 'ssh_key'],
    ['sshkey', 'sshkey'],
    ['ssh_passphrase', 'ssh_passphrase'],
    ['ssh.private_key', 'private_key'],
    ['private_key_base64', 'private_key'],
    ['private.key.pem', 'private.key'],
  ])('%s matches %s', (name, keyword) => {
    expect(firstMatch(ssh, name)).toBe(keyword)
  })

  it.each(['ssh_key_path', 'sshkey_file', 'ssh_passphrase_hint', 'deploy_ssh', 'public_key'])(
    "%s doesn't match: an SSH keyword must end the name",
    (name) => {
      expect(firstMatch(ssh, name)).toBeNull()
    },
  )

  it.each([
    '"ssh-rsa AAAAB3Nza',
    "'ssh-ed25519 AAAAC3Nza",
    '`ecdsa-sha2-nistp256 AAAAE2',
    '"SSH-RSA AAAAB3',
  ])('skips a public key value: %s', (value) => {
    expect(firstMatch(ssh, 'ssh_key', value)).toBeNull()
    expect(firstMatch(ssh, 'private_key', value)).toBeNull()
  })
})
