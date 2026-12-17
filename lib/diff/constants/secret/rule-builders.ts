import type { NamedRuleData, NameRule, SecretScan } from '@/types/diff/secret'
import { LITERAL_AFTER } from '../../regex/secret/literals'
import { SECRET_NAME } from '../../regex/secret/names'
import { verboseRegex } from '../../regex/verbose'
import { PRIVATE_KEY_PATTERNS, PUBLIC_KEY_TYPES } from '../patterns'

// A name rule recognises a secret-sounding name assigned a hard-coded value. ASSIGNED_NAME finds
// the names with a hard-coded value on the line; a rule only checks the name (lowercased, with
// camelCase already split into `_`).

// A value rule recognises a secret by its format, so its regex is used as it is.
export const valueRule = (name: string, regex: RegExp): SecretScan => ({
  name,
  kind: 'value',
  regex,
})

// The catch-all `*_secret` rule (GENERIC_SECRET).
//   Matches: `client_secret = "abcd1234"`  Doesn't match: `const secret = getSecret();`
export const GENERIC_SECRET_RULE: SecretScan = {
  name: 'GENERIC_SECRET',
  kind: 'name',
  regex: verboseRegex('i')`
    ${SECRET_NAME}     # a name with secret as a whole word, then = or : (SECRET_NAME)
    ${LITERAL_AFTER}   # then a hard-coded value (LITERAL_AFTER)
  `,
}

// In a named rule, `.` and `_` both join words: github.token is github_token.
const withUnderscores = (name: string): string => name.replaceAll('.', '_')

// A rule with `parts` matches a name that contains one of them, after `.` becomes `_`:
//   { parts: ['github_token'] } matches `config.github.token` (read as config_github_token).
// A rule with `check` runs it on the lowercased name as written, `.` included:
//   { check: (name) => SLACK_TOKEN_NAME.test(name) } matches `slack_bot_token`, but not
//   `slack_b.x_token`.
export const namedRule = (rule: NamedRuleData): NameRule => ({
  name: rule.name,
  matches: ({ name }) => {
    const joined = withUnderscores(name)
    return 'parts' in rule ? rule.parts.some((part) => joined.includes(part)) : rule.check(name)
  },
})

// More name may follow the keyword: DB_PASSWORD_PROD counts. A keyword is matched as written, so
// api.key and api_key are separate keywords; the finding names the first one that matches.
export const keywordRules = (keywords: readonly string[]): NameRule[] =>
  keywords.map((keyword) => ({ name: keyword, matches: ({ name }) => name.includes(keyword) }))

// The value keeps its opening quote.
const isPublicKey = (value: string): boolean => {
  const text = value.slice(1).toLowerCase()
  return PUBLIC_KEY_TYPES.some((type) => text.startsWith(type))
}

// An SSH keyword must end the name: SSH_KEY_PATH and SSH_KEYGEN_ARGS don't hold a key. A private
// key may not: PRIVATE_KEY_BASE64 does hold one. A public key isn't a secret, so its value is
// skipped.
export const sshKeywordRules = (keywords: readonly string[]): NameRule[] =>
  keywords.map((keyword) => {
    const isPrivateKey = PRIVATE_KEY_PATTERNS.includes(keyword)
    return {
      name: keyword,
      matches: ({ name, value }) => {
        if (isPublicKey(value)) {
          return false
        }
        if (isPrivateKey) {
          return name.includes(keyword)
        } else {
          return name.endsWith(keyword)
        }
      },
    }
  })
