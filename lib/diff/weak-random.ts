// R15 (S8-C2): Math.random() for a value meant to be secret. Math.random() is predictable, so a
// token, password, salt or code made from it can be guessed. The name the value is assigned to
// says what it's for; one finding per file (firstNonImportMatch).

import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import { NAME_WORD_BREAK, RANDOM_ASSIGNMENT } from './regex/weak-random'
import { addLineNumber } from './util/finding-id'
import { firstNonImportMatch } from './util/first-non-import-match'
import { RISK_RULES } from './util/risk-scoring'

// Words in a name that mark a secret. `key` and `code` count only after another word (apiKey,
// resetCode): alone they're usually a React list key or a status code.
const SECRET_WORDS = new Set([
  'token',
  'secret',
  'nonce',
  'password',
  'passwd',
  'pwd',
  'otp',
  'salt',
  'session',
  'csrf',
  'xsrf',
  'pin',
  'apikey',
])
const SECRET_WORDS_AFTER_ANOTHER = new Set(['key', 'code'])

// A plural counts as the word: tokens, salts, apiKeys.
const singular = (word: string): string => (word.length > 3 ? word.replace(/s$/, '') : word)

/** True when the name, split into words, names a secret (lib/diff/weak-random.ts). */
export const isSecretName = (name: string): boolean => {
  const words = name
    .split(NAME_WORD_BREAK)
    .filter(Boolean)
    .map((word) => singular(word.toLowerCase()))
  return words.some(
    (word, index) => SECRET_WORDS.has(word) || (index > 0 && SECRET_WORDS_AFTER_ANOTHER.has(word)),
  )
}

const secretRandom = (line: string): string | null => {
  const match = RANDOM_ASSIGNMENT.exec(line)
  return match && isSecretName(match[1]) ? match[0].trim() : null
}

export const findWeakRandomSecret = (
  { added, addedLineNumbers }: DiffHunks,
  filename: string,
): Pattern | null => {
  const hit = firstNonImportMatch(added, secretRandom, addedLineNumbers)
  if (!hit) return null

  const finding: Pattern = {
    ruleId: RULE_IDS.WEAK_RANDOM,
    severity: RISK_RULES[RULE_IDS.WEAK_RANDOM].severity,
    filename,
    message: `Math.random() used for a secret in ${filename}: "${hit.match}"`,
    evidence: added[hit.index].trim(),
  }
  return addLineNumber(finding, addedLineNumbers?.[hit.index])
}
