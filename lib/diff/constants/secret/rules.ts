import type { KeywordScanType, NamedRuleData, NameRule, SecretScan } from '@/types/diff/secret'
import { SLACK_TOKEN_NAME } from '../../regex/secret/names'
import { verboseRegex } from '../../regex/verbose'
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
  // The header line of a private key of any type.
  //   Matches: `-----BEGIN RSA PRIVATE KEY-----`  Doesn't match: `-----BEGIN PUBLIC KEY-----`
  valueRule('PRIVATE_KEY', /-----BEGIN [A-Z ]*PRIVATE KEY-----/),
  // An AWS access key ID.
  //   Matches: `AKIA` + 16 characters  Doesn't match: `AKIAIOSFODNN7XAMPL3` (15)
  valueRule(
    'AWS_ACCESS_KEY',
    verboseRegex`
      \b
      (?: AKIA | ASIA )   # AKIA, or ASIA for a temporary key
      [0-9A-Z]{16}        # then exactly 16 capitals or digits
      \b
    `,
  ),
  // A GitHub token.
  //   Matches: `ghp_` + 36 characters  Doesn't match: `ghp_abc`
  valueRule(
    'GITHUB_TOKEN',
    verboseRegex`
      \b
      (?:
        gh[pousr]_                      # ghp_, gho_, ghu_, ghs_ or ghr_,
        [A-Za-z0-9]{20,}                #   then 20 or more letters or digits
        |
        github_pat_ [A-Za-z0-9_]{20,}   # or github_pat_, then 20 or more letters, digits or _
      )
    `,
  ),
  // A Slack token.
  //   Matches: `xoxb-` + 10 or more characters  Doesn't match: `xoxb-abc`
  valueRule(
    'SLACK_TOKEN',
    verboseRegex`
      \b
      xox [abposr] -       # xox, a type letter, then -
      [A-Za-z0-9-]{10,}    # then 10 or more letters, digits or -
    `,
  ),
  // A live Stripe key. A test key (sk_test_) isn't a secret.
  //   Matches: `sk_live_` + 16 or more characters  Doesn't match: `sk_test_…`
  valueRule(
    'STRIPE_SECRET',
    verboseRegex`
      \b
      [sr]k_live_          # sk_live_ (secret) or rk_live_ (restricted)
      [A-Za-z0-9]{16,}     # then 16 or more letters or digits
    `,
  ),
  // A JWT: its header and payload are base64 JSON, so both start with `eyJ` ({").
  //   Matches: `eyJhbGciOiJIUzI1NiJ9.eyJ…`  Doesn't match: `eyJhbGciOiJIUzI1.eyJzdWIi`
  valueRule(
    'JWT',
    verboseRegex`
      \b
      eyJ [\w-]{10,}    # the header: eyJ, then 10 or more letters, digits, _ or -
      \.                # a dot
      eyJ [\w-]{10,}    # the payload, the same way
    `,
  ),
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

// After these, the catch-all `*_secret` rule (GENERIC_SECRET_RULE) runs on the line.
export const SECRET_NAME_RULES: readonly NameRule[] = NAMED_RULES.map(namedRule)

export const KEYWORD_RULES: Record<KeywordScanType, readonly NameRule[]> = {
  // SSH_PATTERNS, where an SSH keyword must end the name.
  //   Matches: `const ssh_key = "abcd1234efgh5678";`
  //   Doesn't match: `const ssh_key_path = "/home/u/.ssh/id_rsa";`
  ssh: sshKeywordRules(SSH_PATTERNS),
  // PASSWORD_PATTERNS.
  //   Matches: `const password = "hunter2xyz";`  Doesn't match: `const password = getPassword();`
  password: keywordRules(PASSWORD_PATTERNS),
  // API_KEY_PATTERNS.
  //   Matches: `apiKey = "abcd1234efgh5678"`  Doesn't match: `type Keys = "password" | "apiKey";`
  apiKey: keywordRules(API_KEY_PATTERNS),
}
