export const AUTH_PATTERNS = [
  "if (!user.hasPermission",
  "if (user.isAdmin",
  "hasPermission",
  "permission validation",
];

export const PASSWORD_HASHING_PATTERNS = [
  "bcrypt",
  "bcryptjs",
  "argon2",
  "scrypt",
  "pbkdf2",
  "pbkdf2Sync(",
  "scryptSync(",
];

export const CRYPTO_ALGO_PATTERNS = ["md5", "sha1", "des", "3des", "ecb"];

export const PROD_CONFIG_CHANGE_PATTERNS: readonly RegExp[] = [
  // RX-002: NODE_ENV set to prod or production with `=`, `:` or a space; not a `==` comparison.
  //   Matches: `NODE_ENV=production`  Doesn't match: `if (env.NODE_ENV == "production") {}`
  //   (rules.R009.test.ts)
  /\bNODE_ENV(?:\s*(?::|=(?!=))\s*|\s+)["'`]?prod(?:uction)?\b/i,
  // RX-003: a `production:` or `prod:` key at the start of a line (YAML, JSON), not `::`.
  //   Matches: `production:`  (rules.R009.test.ts)  Doesn't match: `prod::start` (no test)
  /^\s*["']?(?:production|prod)["']?\s*:(?!:)/i,
  // RX-004: an upper-case PROD_ or PRODUCTION_ name assigned with `=` (not `==`) or `:`.
  //   Matches: `PROD_DATABASE_URL=postgres://db`  (rules.R009.test.ts)
  //   Doesn't match: `if (PROD_MODE == x)` (no test)
  /\b(?:PROD|PRODUCTION)_[A-Z0-9_]+\s*(?::|=(?!=))/,
  // RX-005: a `--prod` or `--production` command-line flag.
  //   Matches: `npm run build -- --prod`  (rules.R009.test.ts)
  //   Doesn't match: `--products` (no test)
  /(?:^|\s)--prod(?:uction)?\b/,
];

// RX-006: piece: an optional `window.`, `self.` or `globalThis.` before the location owner.
//   Matches: `window.` in `window.top.location`  Doesn't match: `router.` in `router.location`
//   (rules.R015.test.ts)
const GLOBAL_PREFIX = String.raw`(?:(?:window|self|globalThis)\.)?`;
// RX-007: piece: the global object that owns `location`.
//   Matches: `document`  Doesn't match: `router`  (rules.R015.test.ts)
const LOCATION_OWNER = String.raw`(?:window|document|self|top|parent|globalThis)`;
// RX-008: piece: RX-006 + RX-007 + `.location`.
//   Matches: `window.parent.location`  Doesn't match: `this.location`  (rules.R015.test.ts)
const LOCATION_OBJECT = String.raw`${GLOBAL_PREFIX}${LOCATION_OWNER}\.location`;
// RX-009: piece: lookbehind; the match can't start after a letter, digit, `_`, `.` or `$`, so
//   `parent.location` inside `foo.parent.location` isn't matched.
//   Matches: `parent.location.href = next;`
//   Doesn't match: `foo.parent.location = x;`  (rules.R015.test.ts)
const NOT_A_PROPERTY = String.raw`(?<![\w.$])`;

// A navigation target that can't run script: one string literal that is the whole value
// and points to a relative path or an http(s) URL, e.g. "/login", "./next", "?page=2",
// "https://example.com". "//host", "javascript:…", `${…}` and concatenation don't match.
// RX-010: piece: the opening quote, captured so RX-013 can require the same one.
//   Matches: `"`, `'` or a backtick  Doesn't match: `(`  (rules.R015.test.ts)
const QUOTE = String.raw`(["'\x60])`;
// RX-011: piece: how a safe URL starts: `/` (but not `//`), `./`, `../`, `?`, `#` or `http(s)://`.
//   Matches: `/login`, `?page=2`  Doesn't match: `//evil.com`, `javascript:`  (rules.R015.test.ts)
const SAFE_URL_START = String.raw`(?:\/(?!\/)|\.\.?\/|[?#]|https?:\/\/)`;
// RX-012: piece: the rest of the string: no quote, backslash or newline, and no `${`.
//   Matches: `login` in `"/login"`  Doesn't match: `${id}` in `/users/${id}`  (rules.R015.test.ts)
const LITERAL_BODY = String.raw`(?:(?!\$\{)[^"'\x60\\\n])*`;
// RX-013: piece: backreference to the quote RX-010 captured.
//   Matches: `"` after `"/login`  Doesn't match: `'` after `"/login` (no test)
const CLOSING_QUOTE = String.raw`\1`;
// RX-014: piece: after the closing quote, only spaces then `;`, `)`, `,`, a `//` comment or
//   the end of the line, so a concatenated value isn't safe.
//   Matches: `; // after sign-out`  Doesn't match: ` + q;`  (rules.R015.test.ts)
const END_OF_VALUE = String.raw`\s*(?:[;),]|\/\/|$)`;
// RX-015: piece: a whole safe value: RX-010 + RX-011 + RX-012 + RX-013 + RX-014.
//   Matches: `"/login";`  Doesn't match: `"/x" + q;`  (rules.R015.test.ts)
const SAFE_NAVIGATION_TARGET = `${QUOTE}${SAFE_URL_START}${LITERAL_BODY}${CLOSING_QUOTE}${END_OF_VALUE}`;
// RX-016: piece: lookahead; what follows (after spaces) isn't a safe value (RX-015).
//   Matches before: ` nextUrl;`  Doesn't match before: ` "/login";`  (rules.R015.test.ts)
const UNSAFE_VALUE = String.raw`(?!\s*${SAFE_NAVIGATION_TARGET})`;

// RX-017: R015: an assignment (not `==`) to a global location or its `.href`, or to
//   `location.href`, whose value isn't safe (RX-009, RX-008, RX-016).
//   Matches: `window.location.href = params.get("next");`
//   Doesn't match: `window.location.href = "/login";`  (rules.R015.test.ts)
//   See KNOWN-LIMITATIONS: a bare `location = url` isn't flagged.
const LOCATION_ASSIGNMENT = new RegExp(
  String.raw`${NOT_A_PROPERTY}(?:${LOCATION_OBJECT}(?:\.href)?|location\.href)\s*=(?!=)${UNSAFE_VALUE}`,
);
// RX-018: R015: a `location.assign(` or `location.replace(` call whose argument isn't safe.
//   Matches: `location.assign(url);`
//   Doesn't match: `window.location.assign("https://example.com");`
//   (rules.R015.test.ts)
const LOCATION_NAVIGATE_CALL = new RegExp(
  String.raw`${NOT_A_PROPERTY}(?:${LOCATION_OBJECT}|location)\.(?:assign|replace)\s*\(${UNSAFE_VALUE}`,
);

export const UNSAFE_NAVIGATION_PATTERNS: readonly RegExp[] = [
  LOCATION_ASSIGNMENT,
  LOCATION_NAVIGATE_CALL,
];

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
];
