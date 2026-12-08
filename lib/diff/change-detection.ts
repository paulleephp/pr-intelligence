// import { verboseRegex } from "./regex/verbose";

export const AUTH_PATTERNS = [
  'if (!user.hasPermission',
  'if (user.isAdmin',
  'hasPermission',
  'permission validation',
]

export const PASSWORD_HASHING_PATTERNS = [
  'bcrypt',
  'bcryptjs',
  'argon2',
  'scrypt',
  'pbkdf2',
  'pbkdf2Sync(',
  'scryptSync(',
]

export const CRYPTO_ALGO_PATTERNS = ['md5', 'sha1', 'des', '3des', 'ecb']

export const DANGEROUS_CODE_PATTERNS: readonly RegExp[] = [
  // RX-019: an `eval(` call.
  //   Matches: `eval(userInput);`
  //   Doesn't match: `const era = 'medieval(ish)';`  (rules.R016.test.ts)
  /\beval\s*\(/,
  // RX-020: the `new Function(` constructor (capital F).
  //   Matches: `new Function('a', body)`  Doesn't match: `new function () {}`  (rules.R016.test.ts)
  /\bnew\s+Function\s*\(/,
  // RX-021: a write to `.innerHTML` or `.outerHTML` with `=` or `+=`, not a `===` comparison.
  //   Matches: `el.innerHTML += row;`  Doesn't match: `if (el.innerHTML === "") {`
  //   (rules.R016.test.ts)
  /\.(?:inner|outer)HTML\s*\+?=(?!=)/,
  /\bdangerouslySetInnerHTML\b/,
  // RX-022: a `document.write(` or `document.writeln(` call.
  //   Matches: `document.writeln(markup);`  (rules.R016.test.ts)
  //   Doesn't match: `document.writer(x)` (no test)
  /\bdocument\.write(?:ln)?\s*\(/,
  /\bchild_process\b/,
  // RX-023: an exec, execSync, execFile, execFileSync, spawn or spawnSync call that isn't a
  //   method call, so `regex.exec(` is skipped.
  //   Matches: `execSync(cmd)`  Doesn't match: `regex.exec(str)`  (rules.R016.test.ts)
  /(?<![\w.])(?:exec|execSync|execFile|execFileSync|spawn|spawnSync)\s*\(/,
]
