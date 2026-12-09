import type { KeywordScanType, SecretScan } from '@/types/diff/secret'
import { SECRET_FILE_KINDS } from '../../regex/secret/literals'
import { API_KEY_PATTERNS, PASSWORD_PATTERNS, SSH_PATTERNS } from '../patterns'
import {
  assignedNameRules,
  genericRule,
  keywordRules,
  sshKeywordRules,
  valueRule,
} from './rule-builders'

// How R007 finds a secret (lib/diff/secret.ts):
// 1. The line is cut to 300 characters and its comments are removed (line-filters.ts).
// 2. Value rules recognise a secret by its format, whatever it's assigned to: `ghp_`, `AKIA`, a private
//    key header, a JWT. They run first, and placeholder words such as "test" don't stop them.
// 3. camelCase names are split (camel-case.ts), and a line with a placeholder word is skipped.
// 4. Name rules recognise a secret by the name it's assigned to: the named rules, the catch-all
//    `*_secret` rule and the keyword rules. The value must be hard-coded (literals.ts).
// rule-builders.ts puts the name rules together. Numbers (RX-nnn): planning/REGEX-INVENTORY.md.

// The message for a rule that needs its own. The others use the rule's name.
export const SECRET_MESSAGES: Readonly<Record<string, string>> = {
  JWT: "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine.",
}

// The examples are in rules.R007.formats.test.ts unless marked (no test).
export const SECRET_VALUE_RULES: readonly SecretScan[] = [
  // RX-101: the header line of a private key of any type.
  //   Matches: `-----BEGIN RSA PRIVATE KEY-----`  Doesn't match: `-----BEGIN PUBLIC KEY-----`
  valueRule('PRIVATE_KEY', /-----BEGIN [A-Z ]*PRIVATE KEY-----/),
  // RX-102: an AWS access key ID: AKIA (or ASIA, temporary) and exactly 16 capitals or digits.
  //   Matches: `AKIA` + 16 characters  Doesn't match: `AKIAIOSFODNN7XAMPL3` (15)
  valueRule('AWS_ACCESS_KEY', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/),
  // RX-103: a GitHub token: ghp_, gho_, ghu_, ghs_, ghr_ or github_pat_ and 20 or more characters.
  //   Matches: `ghp_` + 36 characters  Doesn't match: `ghp_abc` (no test)
  valueRule('GITHUB_TOKEN', /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/),
  // RX-104: a Slack token: xox, a type letter, `-` and 10 or more characters.
  //   Matches: `xoxb-` + 10 or more characters  Doesn't match: `xoxb-abc` (no test)
  valueRule('SLACK_TOKEN', /\bxox[abposr]-[A-Za-z0-9-]{10,}/),
  // RX-105: a live Stripe key, secret (sk) or restricted (rk), with 16 or more characters.
  //   Matches: `sk_live_` + 16 or more characters  Doesn't match: `sk_test_…` (no test)
  valueRule('STRIPE_SECRET', /\b[sr]k_live_[A-Za-z0-9]{16,}/),
  // RX-106: a JWT: its header and payload both start with `eyJ`, each with 10 or more characters after.
  //   Matches: `eyJhbGciOiJIUzI1NiJ9.eyJ…`  Doesn't match: `eyJhbGciOiJIUzI1.eyJzdWIi`
  valueRule('JWT', /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}/),
]

// Each rule is RX-100 with the name part given here; `[_.]` takes both github_token and github.token.
// The examples are in rules.R007.named-rules.test.ts unless another file is named.
export const SECRET_NAME_RULES: readonly SecretScan[] = [
  // RX-107: a GitHub token.
  //   Matches: `const gh_token = "abcd1234";`
  //   Doesn't match: `const github_token = process.env.GITHUB_TOKEN;`
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('GITHUB_TOKEN', String.raw`github[_.]token|gh[_.]token`),
  // RX-108: an AWS secret, including AWS_SECRET_ACCESS_KEY.
  //   Matches: `AWS_SECRET=abcd1234` in `.env`
  //   Doesn't match: `type aws_secret = "abcdefg"`  (rules.R007.generic-secret.test.ts)
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('AWS_SECRET', String.raw`aws[_.]secret`),
  // RX-109: an AWS access key.
  //   Matches: `const aws_access_key_id = "abcd1234efgh";`
  //   Doesn't match: `AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}` in a workflow
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('AWS_ACCESS_KEY', String.raw`aws[_.]access[_.]key`),
  // RX-110: an encryption key.
  //   Matches: `encryption_key: abcd1234` in YAML
  //   Doesn't match: `encryption_key: config.encryptionKey,`
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('ENCRYPTION_KEY', String.raw`encryption[_.]key`),
  // RX-111: an OAuth token.
  //   Matches: `export OAUTH_TOKEN="abcd1234"`  Doesn't match: `export OAUTH_TOKEN="$OAUTH_TOKEN"`
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('OAUTH_TOKEN', String.raw`oauth[_.]token`),
  // RX-112: a Stripe secret or API key.
  //   Matches: `const stripe_api_key: string = "abcd1234";`
  //   Doesn't match: `const stripe_secret = await vault.read("stripe");`
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('STRIPE_SECRET', String.raw`stripe[_.](?:secret|api[_.]key)`),
  // RX-113: a Slack token, optionally with words in between, as in slack_bot_token.
  //   Matches: `SLACK_WEBHOOK_TOKEN=abcd1234` in `.env`  Doesn't match: `SLACK_BOT_TOKEN=`
  ...assignedNameRules('SLACK_TOKEN', String.raw`slack[_.](?:\w+[_.])?token`),
  // RX-114: a JWT signing secret.
  //   Matches: `jwt_secret = "abcd1234"`  Doesn't match: `const jwt_secret = getSecret();`
  // biome-ignore lint/complexity/noUselessStringRaw: will be replaced with verboseRegex
  ...assignedNameRules('JWT_SECRET', String.raw`jwt[_.]secret`),
  // Last, so a more specific rule names the finding (RX-097).
  ...SECRET_FILE_KINDS.map(genericRule),
]

export const KEYWORD_RULES: Record<KeywordScanType, readonly SecretScan[]> = {
  // RX-115: RX-100 for each keyword in RX-070, where an SSH keyword must end the name.
  //   Matches: `const ssh_key = "abcd1234efgh5678";`
  //   Doesn't match: `SSH_KEY_PATH=/home/u/.ssh/id_rsa`  (rules.R007.ssh-keywords.test.ts)
  ssh: sshKeywordRules(SSH_PATTERNS),
  // RX-116: RX-100 for each keyword in RX-068.
  //   Matches: `const password = "hunter2xyz";`  Doesn't match: `const password = getPassword();`
  //   (rules.R007.keyword-names.test.ts)
  password: keywordRules(PASSWORD_PATTERNS),
  // RX-117: RX-100 for each keyword in RX-067.
  //   Matches: `apiKey = "abcd1234efgh5678"`  Doesn't match: `type Keys = "password" | "apiKey";`
  //   (rules.R007.keyword-names.test.ts)
  apiKey: keywordRules(API_KEY_PATTERNS),
}
