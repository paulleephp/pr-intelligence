import type { SecretFileKind, SecretScan } from '@/types/diff/secret'
import { LITERAL_AFTER } from '../../regex/secret/literals'
import {
  ASSIGNMENT,
  NOT_AFTER_TYPE,
  NOT_PUBLIC_KEY,
  REST_OF_NAME,
  SECRET_NAME,
} from '../../regex/secret/names'
import { verboseRegex } from '../../regex/verbose'
import { PRIVATE_KEY_PATTERNS } from '../patterns'

// A name rule is a name, then an assignment (ASSIGNMENT), then a hard-coded value (LITERAL_AFTER).
// Values differ per file kind, so each name gets one regex per kind.
export const SECRET_FILE_KINDS: readonly SecretFileKind[] = ['code', 'config', 'shell']

// A value rule recognises a secret by its format, so its regex is used as it is, for every file kind.
export const valueRule = (name: string, regex: RegExp): SecretScan => ({
  name,
  kind: 'value',
  regex,
})

// RX-097: the catch-all `*_secret` rule (GENERIC_SECRET).
//   Matches: `client_secret = "abcd1234"`  Doesn't match: `const secret = getSecret();`
//   (rules.R007.generic-secret.test.ts)
export const genericRule = (fileKind: SecretFileKind): SecretScan => ({
  name: 'GENERIC_SECRET',
  kind: 'name',
  fileKind,
  regex: verboseRegex('i')`
    ${SECRET_NAME}               # a *_secret name and its assignment
    ${LITERAL_AFTER[fileKind]}   # then a hard-coded value
  `,
})

// RX-100: a name that contains `core`.
//   Matches: `const gh_token = "abcd1234";`  Doesn't match: `type GITHUB_TOKEN_KIND = "classic";`
//   (rules.R007.named-rules.test.ts)
export const assignedNameRules = (
  name: string,
  core: RegExp | string,
  afterCore: RegExp = verboseRegex`${REST_OF_NAME}${ASSIGNMENT}`,
): SecretScan[] =>
  SECRET_FILE_KINDS.map((fileKind) => ({
    name,
    kind: 'name',
    fileKind,
    regex: verboseRegex('i')`
      ${NOT_AFTER_TYPE}
      (?<! [\w.] )                 # at the start of a name
      [\w.]*                       # any start of the name
      (?: ${core} )                # the part the rule looks for
      ${afterCore}                 # the rest of the name and the assignment
      ${LITERAL_AFTER[fileKind]}   # then a hard-coded value
    `,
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
      verboseRegex`
        ${restOfName}       # in a private key name only, the rest of the name
        ${ASSIGNMENT}
        ${NOT_PUBLIC_KEY}
      `,
    )
  })
