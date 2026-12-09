import type { SecretFileKind, SecretScan } from '@/types/diff/secret'
import { literalAfter, SECRET_FILE_KINDS } from '../../regex/secret/literals'
import { PRIVATE_KEY_PATTERNS } from '../patterns'

// A name rule is a name, then an assignment (RX-095), then a hard-coded value (RX-093). Values differ
// per file kind, so each name gets one regex per kind.

// A value rule recognises a secret by its format, so its regex is used as it is, for every file kind.
export const valueRule = (name: string, regex: RegExp): SecretScan => ({
  name,
  kind: 'value',
  regex,
})

// RX-094: piece: an optional TypeScript type after the name.
//   Matches: `: string` in `const password: string = "hunter2xyz";`
//   Doesn't match: `: string | undefined`  (rules.R007.keyword-decisions.test.ts)
const TYPE_ANNOTATION = String.raw`(?:\??\s*:\s*[\w.$<>[\]]+)?`
// RX-095: piece: what joins a name to its value: the closing quote and `]` of a key if there are any,
//   then `=`, `??=`, `||=`, `&&=` (each may follow RX-094), `:` or `:=`. Not `==`.
//   Matches: `'] = ` in `config['password'] = 'hunter2xyz';`  (rules.R007.keyword-decisions.test.ts)
//   Doesn't match: ` == ` in `if (secret == "abcd") {}`  (rules.R007.generic-secret.test.ts)
const ASSIGNMENT = String.raw`["']?\]?\s*(?:${TYPE_ANNOTATION}\s*(?:\?\?|\|\||&&)?=(?!=)|:=?)\s*`

// RX-096: piece: a name with `secret` as a whole word between `_`, `.` or the ends of the name, then
//   RX-095. Not right after `type `, which makes it a type alias.
//   Matches: `client_secret = `, `webhook.secret = `  Doesn't match: `secretary: `
//   (rules.R007.generic-secret.test.ts)
const SECRET_NAME = String.raw`(?<!\btype\s+)\b(?:[\w.]*[_.])?secret(?:[_.][\w.]*)?${ASSIGNMENT}`
// RX-097: built: the catch-all `*_secret` rule (GENERIC_SECRET): RX-096 + RX-093, in any case.
//   Matches: `client_secret = "abcd1234"`  Doesn't match: `const secret = getSecret();`
//   (rules.R007.generic-secret.test.ts)
export const genericRule = (fileKind: SecretFileKind): SecretScan => ({
  name: 'GENERIC_SECRET',
  kind: 'name',
  fileKind,
  regex: new RegExp(`${SECRET_NAME}${literalAfter(fileKind)}`, 'i'),
})

// RX-098: piece: whatever is left of the name after the part a rule looks for; may be empty.
//   Matches: `_id` in `aws_access_key_id`  (rules.R007.named-rules.test.ts)
//   Doesn't match: `-prod` in `password-prod`  (rules.R007.keyword-decisions.test.ts)
const REST_OF_NAME = String.raw`[\w.]*`
// RX-099: piece: lookahead: the value isn't a public SSH key, which is no secret.
//   Matches: `"abcd1234efgh5678"`  Doesn't match: `"ssh-ed25519 AAAAC3Nza…"`
//   (rules.R007.ssh-keywords.test.ts)
const NOT_PUBLIC_KEY = String.raw`(?!["'\x60]?(?:ssh-rsa|ssh-ed25519|ecdsa-sha2-))`

// RX-100: built: a name that contains `core`, then `afterCore` (RX-098 + RX-095 unless given), then
//   RX-093, in any case. Not right after `type `. The lookbehind makes it start at the start of a name.
//   Matches: `const gh_token = "abcd1234";`  Doesn't match: `type GITHUB_TOKEN_KIND = "classic";`
//   (rules.R007.named-rules.test.ts)
export const assignedNameRules = (
  name: string,
  core: string,
  afterCore = `${REST_OF_NAME}${ASSIGNMENT}`,
): SecretScan[] =>
  SECRET_FILE_KINDS.map((fileKind) => ({
    name,
    kind: 'name',
    fileKind,
    regex: new RegExp(
      String.raw`(?<!\btype\s+)(?<![\w.])[\w.]*(?:${core})${afterCore}${literalAfter(fileKind)}`,
      'i',
    ),
  }))

// A `.` in a keyword is a real dot, as in config.api.key.
const escapeKeyword = (keyword: string): string => keyword.replaceAll('.', String.raw`\.`)

// One RX-100 rule per keyword. More name may follow the keyword: DB_PASSWORD_PROD counts.
export const keywordRules = (keywords: readonly string[]): SecretScan[] =>
  keywords.flatMap((keyword) => assignedNameRules(keyword, escapeKeyword(keyword)))

// An SSH keyword must end the name: SSH_KEY_PATH and SSH_KEYGEN_ARGS don't hold a key. A private key
// may not: PRIVATE_KEY_BASE64 does hold one. A public key isn't a secret, so its value is skipped.
export const sshKeywordRules = (keywords: readonly string[]): SecretScan[] =>
  keywords.flatMap((keyword) => {
    const restOfName = PRIVATE_KEY_PATTERNS.includes(keyword) ? REST_OF_NAME : ''
    return assignedNameRules(
      keyword,
      escapeKeyword(keyword),
      `${restOfName}${ASSIGNMENT}${NOT_PUBLIC_KEY}`,
    )
  })
