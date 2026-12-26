import { verboseRegex } from './verbose'

// R023: Math.random() assigned to a name, so weak-random.ts can tell from the name whether the
// value is meant to be secret (CWE-338).

// A name or key, then `=` or `:`, then a value with Math.random() in it, on the same line. The
//   name is group 1, without quotes or the object before it.
//   Matches: `const token = Math.random().toString(36)` (token),
//     `{ resetCode: String(Math.random()).slice(2, 8) }` (resetCode), `this.salt = Math.random()`
//   In `{ id: user.id, token: Math.random() }` the name is token, not id, and in
//   `const token: string = Math.random().toString(36)` token, not string.
//   Doesn't match: `if (token === Math.random())`, `shuffle(Math.random())`  (rules.R023.test.ts)
export const RANDOM_ASSIGNMENT = verboseRegex`
  (?<! [\w$] )
  ['"]? ( [A-Za-z_$] [\w$]* ) ['"]?     # the name, maybe quoted
  (?:                                   # a TypeScript type annotation, then =:
    \s* : \s* [\w$.<>[\]|&\x20]+?        #   string, number, Array<string>
    (?= \s* =(?!=) )
  )?
  \s* (?: : | =(?!=) ) \s*              # a key or an assignment, not a comparison
  [^;=:]*?                              # the start of the value, in the same statement and
                                        #   not past another key, so the name nearest the
                                        #   call is the one read
  \b Math \. random \s* \( \s* \)
`

// Where a name splits into words: before a capital that follows a lowercase letter or a digit,
//   and at `_`, `-` and `$`.
//   Matches: between `reset` and `Code` in `resetCode`, the `_` in `csrf_token`
export const NAME_WORD_BREAK = verboseRegex`
  (?<= [a-z0-9] ) (?= [A-Z] ) | [_$-]+
`
