import type { KeywordScanType, NamedRuleData, NameRule, SecretScan } from '@/lib/types/diff/secret'
import { SLACK_TOKEN_NAME } from '../../regex/secret/names'
import { verboseRegex } from '../../regex/verbose'
import { API_KEY_PATTERNS, PASSWORD_PATTERNS, SSH_PATTERNS } from '../patterns'
import { keywordRules, namedRule, sshKeywordRules, valueRule } from './rule-builders'

// How a secret is found (lib/diff/secret.ts):
// 1. The line is cut to 300 characters and its comments are removed (line-filters.ts).
// 2. Value rules recognise a secret by its format, whatever it's assigned to: `ghp_`, `AKIA`, a
//    private key header, a JWT. They're R03's whole check since S8-C12, and placeholder words
//    such as "test" don't stop them.
// 3. The name rules serve only findFirstTokenOrNameSecret, which "Ask Claude" uses to hold back
//    lines (hasAnySecret); they never make an R03 finding. camelCase names are split
//    (camel-case.ts) and a line with a placeholder word is skipped. Then the named rules, the
//    catch-all `*_secret` rule and the keyword rules recognise a secret by the name it's assigned
//    to. ASSIGNED_NAME (regex/secret/names.ts) finds each name assigned a hard-coded value
//    (literals.ts); the rules below are plain data checked against those names
//    (rule-builders.ts).

// The message for a rule that needs its own. The others use the rule's name.
export const SECRET_MESSAGES: Readonly<Record<string, string>> = {
  JWT: "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine.",
}

export const SECRET_VALUE_RULES: readonly SecretScan[] = [
  valueRule('PRIVATE_KEY', /-----BEGIN [A-Z ]*PRIVATE KEY-----/),
  valueRule(
    'AWS_ACCESS_KEY',
    verboseRegex`
      \b
      (?: AKIA | ASIA )   # AKIA, or ASIA for a temporary key
      [0-9A-Z]{16}        # then exactly 16 capitals or digits
      \b
    `,
  ),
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
  valueRule(
    'SLACK_TOKEN',
    verboseRegex`
      \b
      xox [abposr] -       # xox, a type letter, then -
      [A-Za-z0-9-]{10,}    # then 10 or more letters, digits or -
    `,
  ),
  valueRule(
    'STRIPE_SECRET',
    verboseRegex`
      \b
      [sr]k_live_          # sk_live_ (secret) or rk_live_ (restricted); a test key
                           #   (sk_test_) isn't a secret, so it isn't matched
      [A-Za-z0-9]{16,}     # then 16 or more letters or digits
    `,
  ),
  // OpenAI (S8-C12): a project, service-account or admin key, or a legacy key. OpenAI doesn't
  //   publish a length; project keys run to about 160 characters, so 40 or more after the prefix
  //   is a floor, and a legacy key is `sk-` and exactly 48 letters or digits. `sk-ant-` (Anthropic)
  //   can't match: `ant` is followed by `-`.
  //   Matches: `sk-proj-` + 40 or more  Doesn't match: `sk-button`, `sk-ant-api03-…`
  valueRule(
    'OPENAI_API_KEY',
    verboseRegex`
      \b sk-
      (?:
        (?: proj | svcacct | admin ) -   # sk-proj-, sk-svcacct- or sk-admin-,
        [A-Za-z0-9_-]{40,}               #   then 40 or more letters, digits, _ or -
        |
        [A-Za-z0-9]{48} \b               # or a legacy key: exactly 48 letters or digits
      )
    `,
  ),
  // Anthropic (S8-C12): `sk-ant-api03-` in Anthropic's docs; an admin key is `sk-ant-admin01-`.
  //   The length isn't published; 80 or more after the prefix is a floor below today's keys.
  //   Matches: `sk-ant-api03-` + 80 or more  Doesn't match: `sk-ant-api03-` alone
  valueRule(
    'ANTHROPIC_API_KEY',
    verboseRegex`
      \b sk-ant- (?: api | admin ) \d{2} -   # sk-ant-api03- or sk-ant-admin01-
      [A-Za-z0-9_-]{80,}                    # then 80 or more letters, digits, _ or -
    `,
  ),
  // Google API key (S8-C12): AIza, then exactly 35 letters, digits, _ or - (39 in all).
  //   Matches: `AIza` + 35  Doesn't match: `AIzaSy…`
  valueRule(
    'GOOGLE_API_KEY',
    verboseRegex`
      \b AIza [A-Za-z0-9_-]{35}
      (?! [A-Za-z0-9_-] )   # and no more of them
    `,
  ),
  // GitLab personal, project or group access token (S8-C12): glpat-, then 20 or more letters,
  //   digits, _ or - (newer tokens are longer).
  //   Matches: `glpat-` + 20  Doesn't match: `'glpat-'` alone
  valueRule('GITLAB_TOKEN', /\bglpat-[A-Za-z0-9_-]{20,}/),
  // npm token (S8-C12): npm_, then exactly 36 letters or digits (the last 6 a checksum).
  //   Matches: `npm_` + 36  Doesn't match: `npm_config_registry`
  valueRule('NPM_TOKEN', /\bnpm_[A-Za-z0-9]{36}\b/),
  // SendGrid API key (S8-C12): always 69 characters, SG. then 22, a dot, then 43.
  //   Matches: `SG.` + 22 + `.` + 43  Doesn't match: `SG.Central`
  valueRule(
    'SENDGRID_API_KEY',
    verboseRegex`
      \b SG \. [A-Za-z0-9_-]{22}   # SG. then 22 letters, digits, _ or -
      \. [A-Za-z0-9_-]{43}         # a dot, then 43 more
      (?! [A-Za-z0-9_-] )          # and no more of them
    `,
  ),
  valueRule(
    'JWT',
    verboseRegex`
      \b
      eyJ [\w-]{10,}    # the header: eyJ, then 10 or more letters, digits, _ or -;
                        #   eyJ is base64 for {" (the start of a JSON object), which is
                        #   why both parts start with it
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
