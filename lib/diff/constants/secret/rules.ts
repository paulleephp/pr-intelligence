import type { KeywordScanType, NamedRuleData, NameRule, SecretScan } from '@/types/diff/secret'
import { SLACK_TOKEN_NAME } from '../../regex/secret/names'
import { API_KEY_PATTERNS, PASSWORD_PATTERNS, SSH_PATTERNS } from '../patterns'
import { keywordRules, namedRule, sshKeywordRules, valueRule } from './rule-builders'

// How R007 finds a secret (lib/diff/secret.ts):
// 1. The line is cut to 300 characters and its comments are removed (line-filters.ts).
// 2. Value rules recognise a secret by its format, whatever it's assigned to: `ghp_`, `AKIA`, a private
//    key header, a JWT. They run first, and placeholder words such as "test" don't stop them.
// 3. camelCase names are split (camel-case.ts), and a line with a placeholder word is skipped.
// 4. Name rules recognise a secret by the name it's assigned to: the named rules, the catch-all
//    `*_secret` rule and the keyword rules. ASSIGNED_NAME (regex/secret/names.ts) finds each name
//    assigned a hard-coded value (literals.ts); the rules below are plain data checked against
//    those names (rule-builders.ts).

// The message for a rule that needs its own. The others use the rule's name.
export const SECRET_MESSAGES: Readonly<Record<string, string>> = {
  JWT: "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine.",
}

export const SECRET_VALUE_RULES: readonly SecretScan[] = [
  // RX-101: the header line of a private key of any type.
  //   Matches: `-----BEGIN RSA PRIVATE KEY-----`  Doesn't match: `-----BEGIN PUBLIC KEY-----`
  valueRule('PRIVATE_KEY', /-----BEGIN [A-Z ]*PRIVATE KEY-----/),
  // RX-102: an AWS access key ID: AKIA (or ASIA, temporary) and exactly 16 capitals or digits.
  //   Matches: `AKIA` + 16 characters  Doesn't match: `AKIAIOSFODNN7XAMPL3` (15)
  valueRule('AWS_ACCESS_KEY', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/),
  // RX-103: a GitHub token: ghp_, gho_, ghu_, ghs_, ghr_ or github_pat_ and 20 or more characters.
  //   Matches: `ghp_` + 36 characters  Doesn't match: `ghp_abc`
  valueRule('GITHUB_TOKEN', /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/),
  // RX-104: a Slack token: xox, a type letter, `-` and 10 or more characters.
  //   Matches: `xoxb-` + 10 or more characters  Doesn't match: `xoxb-abc`
  valueRule('SLACK_TOKEN', /\bxox[abposr]-[A-Za-z0-9-]{10,}/),
  // RX-105: a live Stripe key, secret (sk) or restricted (rk), with 16 or more characters.
  //   Matches: `sk_live_` + 16 or more characters  Doesn't match: `sk_test_…`
  valueRule('STRIPE_SECRET', /\b[sr]k_live_[A-Za-z0-9]{16,}/),
  // RX-106: a JWT: its header and payload both start with `eyJ`, each with 10 or more characters after.
  //   Matches: `eyJhbGciOiJIUzI1NiJ9.eyJ…`  Doesn't match: `eyJhbGciOiJIUzI1.eyJzdWIi`
  valueRule('JWT', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}/),
]

// Named rules as data. A name matches if it contains one of the parts, with `.` read as `_`.
// The first rule that matches names the finding, so the more specific rules come first.
const NAMED_RULES: readonly NamedRuleData[] = [
  // Matches: `const gh_token = "abcd1234";`
  // Doesn't match: `const github_token = process.env.GITHUB_TOKEN;`
  { name: 'GITHUB_TOKEN', parts: ['github_token', 'gh_token'] },
  // Matches: `const aws_secret_access_key = "abcd1234";`  Doesn't match: `type aws_secret = "abcdefg"`
  { name: 'AWS_SECRET', parts: ['aws_secret'] },
  // Matches: `const aws_access_key_id = "abcd1234efgh";`
  // Doesn't match: `const aws_access_key_id = process.env.AWS_ACCESS_KEY_ID;`
  { name: 'AWS_ACCESS_KEY', parts: ['aws_access_key'] },
  // Matches: `const encryption_key = "abcd1234";`  Doesn't match: `encryption_key: config.encryptionKey,`
  { name: 'ENCRYPTION_KEY', parts: ['encryption_key'] },
  // Matches: `const oauth_token = "abcd1234";`  Doesn't match: `const oauth_token = getToken();`
  { name: 'OAUTH_TOKEN', parts: ['oauth_token'] },
  // Matches: `const stripe_api_key: string = "abcd1234";`
  // Doesn't match: `const stripe_secret = await vault.read("stripe");`
  { name: 'STRIPE_SECRET', parts: ['stripe_secret', 'stripe_api_key'] },
  // Words may sit in between (SLACK_TOKEN_NAME).
  // Matches: `const slack_webhook_token = "abcd1234";`  Doesn't match: `const slack_bot_token = "";`
  { name: 'SLACK_TOKEN', check: (name) => SLACK_TOKEN_NAME.test(name) },
  // Matches: `jwt_secret = "abcd1234"`  Doesn't match: `const jwt_secret = getSecret();`
  { name: 'JWT_SECRET', parts: ['jwt_secret'] },
]

// After these, the catch-all `*_secret` rule (GENERIC_SECRET_RULE, RX-097) runs on the line.
export const SECRET_NAME_RULES: readonly NameRule[] = NAMED_RULES.map(namedRule)

export const KEYWORD_RULES: Record<KeywordScanType, readonly NameRule[]> = {
  // RX-070's keywords, where an SSH keyword must end the name.
  //   Matches: `const ssh_key = "abcd1234efgh5678";`
  //   Doesn't match: `const ssh_key_path = "/home/u/.ssh/id_rsa";`
  ssh: sshKeywordRules(SSH_PATTERNS),
  // RX-068's keywords.
  //   Matches: `const password = "hunter2xyz";`  Doesn't match: `const password = getPassword();`
  password: keywordRules(PASSWORD_PATTERNS),
  // RX-067's keywords.
  //   Matches: `apiKey = "abcd1234efgh5678"`  Doesn't match: `type Keys = "password" | "apiKey";`
  apiKey: keywordRules(API_KEY_PATTERNS),
}
