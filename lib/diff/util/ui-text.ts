import type { AssignedName } from '@/lib/types/diff/secret'
import { withUnderscores } from '../constants/secret/rule-builders'
import { UI_NAME_ENDINGS } from '../constants/secret/ui-text'
import { MULTI_WORD } from '../regex/secret/literals'

// The value without its quotes. A value cut at the line limit has no closing quote.
const unquoted = (value: string): string => {
  const openingQuote = value[0]
  const text = value.slice(1)
  return text.endsWith(openingQuote) ? text.slice(0, -1) : text
}

// The name's last word is a UI word: `password_label`, `password_too_short`, `api_key.hint`.
const endsInUiWord = (name: string): boolean => {
  const joined = withUnderscores(name)
  return UI_NAME_ENDINGS.some((ending) => joined === ending || joined.endsWith(`_${ending}`))
}

// UI text under a secret-sounding name, which R03's name rules skip (S8-C9): a value of two or
// more words, or a name ending in a UI word. The name is lowercased, with camelCase split.
//   `password_label: 'Your password'` and `password_required = 'x'` are UI text;
//   `db_password = 'S3cr3t!Pass'` isn't.
export const isUiText = ({ name, value }: AssignedName): boolean => {
  const isSentence = MULTI_WORD.test(unquoted(value))
  return isSentence || endsInUiWord(name)
}
