import { verboseRegex } from './verbose'

// R023: Math.random() assigned to a name, so weak-random.ts can tell from the name whether the
// value is meant to be secret (CWE-338).

// A name or key, then `=` or `:`, then a value with Math.random() in it, on the same line. The
//   name is group 1, without quotes or the object before it.
//   Matches: `const token = Math.random().toString(36)` (token),
//     `{ resetCode: String(Math.random()).slice(2, 8) }` (resetCode), `this.salt = Math.random()`
//   Doesn't match: `if (token === Math.random())`, `shuffle(Math.random())`  (rules.R023.test.ts)
export const RANDOM_ASSIGNMENT = verboseRegex`
  (?<! [\w$] )
  ['"]? ( [A-Za-z_$] [\w$]* ) ['"]?     # the name, maybe quoted
  \s* (?: : | =(?!=) ) \s*              # a key or an assignment, not a comparison
  [^;=]*?                               # the start of the value, in the same statement
  \b Math \. random \s* \( \s* \)
`

// Where a name splits into words: before a capital that follows a lowercase letter or a digit,
//   and at `_`, `-` and `$`.
//   Matches: between `reset` and `Code` in `resetCode`, the `_` in `csrf_token`
export const NAME_WORD_BREAK = verboseRegex`
  (?<= [a-z0-9] ) (?= [A-Z] ) | [_$-]+
`
