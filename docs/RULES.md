# Rules

How PR Intelligence decides what to flag. Every rule is deterministic: the same diff always gives the same findings, and no AI is involved. What the rules miss or flag wrongly is in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md); why they work this way is in [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md).

## How severity works

- Each rule has one fixed severity: **low**, **medium**, **high** or **critical**. The exception is R008 (review size), whose severity depends on how many lines the PR changes.
- A file's severity is the highest among its findings, and so is the PR's. There is no numeric score.
- A file with no findings is **None**. A file that wasn't scanned (binary, no diff, or not JS/TS) is listed as **Not scanned**, never as None.

## What gets scanned

Rules run on **JavaScript and TypeScript files only**: `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`. They read the lines the PR adds or removes, not the whole repository.

Other changed files, such as config, `.env`, migrations, dependency manifests, CI workflows, infrastructure and scripts, aren't scanned. They're listed as **files to review**, with their kind and no severity, as a reminder to look at them yourself.

**Test and fixture files** (`__tests__/`, `test/`, `tests/`, `e2e/`, `fixture/`, `fixtures/`, `*.test.*`, `*.spec.*`) get no code rules (user, 2026-12-25, S7.2-T24): their checks, decorators and crypto calls are test data. Only R007's known token formats are checked there, since a real token in a test is still leaked. Path rules (R001, R010, R014) and R008 work as before.

## Rules in use

| Rule | Flags | Severity | Looks at | OWASP Top 10:2025 | CWE |
|------|-------|----------|----------|-------------------|-----|
| R001 | Authentication files modified | low | Path | A07 (points at code to review) | — |
| R002 | Authentication check potentially removed | high | Code | A01 Broken Access Control | CWE-862, CWE-285 |
| R007 | Private key, API key or password | critical | Code | A07 Authentication Failures; A04 for keys | CWE-798, CWE-321 |
| R008 | Review size: a large PR | low, medium or high | Whole PR | — | — |
| R010 | Test files removed | medium | Path | — | — |
| R012 | Insecure crypto algorithm | high | Code | A04 Cryptographic Failures | CWE-327, CWE-328 |
| R013 | Password hashing changed | medium | Code | A04 (points at code to review) | CWE-916 |
| R014 | Security-sensitive path modified | low | Path | A04, A07 (points at code to review) | — |
| R015 | Unsafe navigation: `window.location` set from a dynamic value | high | Code | A05 Injection | CWE-79 |
| R016 | Dangerous code execution or DOM sink | high | Code | A05 Injection | CWE-95, CWE-79, CWE-78 |
| R019 | Hard-coded OAuth `state` or `nonce` | medium | Code | A07 Authentication Failures | CWE-352 |
| R020 | SQL built from strings | high | Code | A05 Injection | CWE-89 |
| R021 | TLS certificate checks turned off | high | Code | A04 Cryptographic Failures | CWE-295 |
| R022 | JWT not verified | high | Code | A07 Authentication Failures | CWE-347 |
| R023 | `Math.random()` used for a secret | medium | Code | A04 Cryptographic Failures | CWE-338 |
| R024 | Auth check may fail open | high | Code | A10 Mishandling of Exceptional Conditions | CWE-636 |
| R025 | CORS open to every site with credentials | medium | Code | A01 Broken Access Control | CWE-942 |

The rule table lives in `lib/diff/util/risk-scoring.ts`.

The OWASP and CWE columns say which weakness each finding relates to (user, 2026-12-25). They're our own mapping, not an official OWASP list, and not a claim to cover the OWASP Top 10: the rules touch 5 of the 10 categories (A01, A04, A05, A07, A10), each through a few line-level patterns, and a rule covers only part of its category. "Points at code to review" means the rule flags a place worth a look, not a weakness in itself. R008 and R010 are about the review, not a weakness.

### R001: authentication files modified
A changed file whose path has an auth keyword at the start of a folder or file name, such as `auth/`, `login.ts`, `session/`, `permissions/`, `sign-in/` or `AuthProvider.tsx`. Since December 2026 (S7-T39) it also matches a keyword in a Next.js route group (`app/(auth)/page.tsx`) and a camelCase word mid-name (`useAuth.ts`, `getSession.ts`). `author.ts` isn't flagged.

### R002: authentication check potentially removed
A permission check such as `if (!user.hasPermission(…))` or `if (user.isAdmin…)` that the PR removes. Since December 2026 (S7-T39) this includes checks with optional chaining (`if (!user?.isAdmin)`) and login checks (`if (!session?.user)`, `if (!this.isLoggedIn())`). If the check is only changed, the finding says so instead. Since December 2026 (S7.2-T14) this also covers calls to permission, role and access checks by common names (`hasAnyPermission`, `hasRole`, `isAllowed`, `isAbleToAccess`, `canAccess`, `checkPermissions`, `requireAuth`, a bare `authorize(…)`, Oso's `oso.authorize`, CASL's `ability.can`, Casbin's `enforcer.enforce` and similar), route decorators that guard a handler or open it to everyone (`@UseGuards`, `@Roles`, `@Authorize`, `@Public`), and removing a `throw new UnauthorizedException(…)` or `ForbiddenException` (or `…Error`) when the file has fewer of them afterwards. Adding such a throw isn't flagged. Since S7.2-T15 each removed check is its own finding, with its line in the old file; a check edited in place is one "changed" finding at its new line; checks that are only added aren't flagged, except a decorator that opens a route to everyone (`@Public()` and the like), reported as "route made public".

### R007: secrets
- **Known token formats:** private key headers (`-----BEGIN … PRIVATE KEY-----`), AWS access keys (`AKIA…`), GitHub tokens (`ghp_…`, `github_pat_…`), Slack tokens (`xox…`), live Stripe keys (`sk_live_…`) and JWTs (`eyJ….eyJ…`).
- **Secret-sounding names given a hard-coded value:** a password, API key, SSH key, `*_secret` or a named credential such as `GITHUB_TOKEN` or `JWT_SECRET`, assigned a quoted literal: `const password = "hunter2xyz";`. A name alone isn't flagged, and neither is a value read from elsewhere (`process.env.X`, a variable, a call).
- Comments are skipped.
- **In test and fixture files** only the known token formats are checked; secret-sounding names are skipped there, since tests are full of `password: 'x'` (S7.2-T24).

### R008: review size
JS/TS lines added plus deleted across the whole PR: 100–199 is low, 200–400 medium, over 400 high, and under 100 gives no finding. Tests, fixtures, mocks, locale files, config files, Storybook stories and formatting-only changes don't count. It's the only finding about the whole PR rather than a file, so it counts in the PR's totals and overall severity but in no file's severity. The same counting gives blast radius its third measure, the largest file.

### R010: test files removed
A deleted file in a test folder (`__tests__/`, `test/`, `tests/`, `e2e/`) or named `*.test.*` or `*.spec.*`.

### R012: insecure crypto algorithm
An added line using a weak algorithm or mode: MD5, SHA-1, DES, 3DES or ECB. One finding per file, at the first matching line that isn't an import, re-export or `require` line; if every match is one, the finding stays on the first. Type-only imports and re-exports (`import type …`, or every name marked `type`) are ignored.

### R013: password hashing changed
An added line that uses a password-hashing library or function: bcrypt, argon2, scrypt or PBKDF2. One finding per file, at the first matching line that isn't an import, re-export or `require` line; if every match is one, the finding stays on the first. Type-only imports and re-exports (`import type …`, or every name marked `type`) are ignored.

### R014: security-sensitive path modified
A changed file whose path has a security keyword at the start of a folder or file name, such as `security/`, `crypto/`, `cryptography/` or `encryption/`.

### R015: unsafe navigation
A write to `window.location` (`=`, `.href =`, `.assign()`, `.replace()`) whose value isn't a plain relative or `http(s)` string, because a `javascript:` URL can run script in the visitor's browser.

### R016: dangerous code execution or DOM sink
New `eval(…)`, `new Function(…)`, `innerHTML`/`outerHTML` writes, `document.write(…)`, or a shell command run with `exec`/`execSync` from `child_process`. One finding per file, at the first matching line that isn't an import, re-export or `require` line; if every match is one, the finding stays on the first. Type-only imports and re-exports (`import type …`, or every name marked `type`) are ignored. So a `child_process` import alone still flags the file.

### R019: hard-coded OAuth state or nonce
An added line with `state=` or `nonce=` followed by a fixed value (letters, digits, `-`, `_`; not `${…}` or a variable), on a line that also has `client_id=`, `redirect_uri=` or `response_type=`. A fixed `state` removes OAuth's login-CSRF protection, and a fixed `nonce` removes OpenID Connect's replay protection. One finding per file, at the first matching line. It doesn't check whether `state` is verified on the callback.

### R020: SQL built from strings
A call to `query(`, `execute(`, `raw(`, `unsafe(`, `$queryRawUnsafe(` or `$executeRawUnsafe(` (bare or as a method) whose SQL text starts with `SELECT`, `INSERT`, `UPDATE` or `DELETE` (any case) and is either a template literal with `${…}` or a quoted string followed by `+`. Tagged templates (`` sql`…` ``, `` Prisma.sql`…` ``) and `?` or `$1` placeholders aren't flagged. One finding per file.

### R021: TLS certificate checks turned off
`rejectUnauthorized` or `strictSSL` set to a literal `false`; `NODE_TLS_REJECT_UNAUTHORIZED` set to `0` (not compared); or `insecure: true` inside an `Agent({…})` on the same line. One finding per file.

### R022: JWT not verified
`jwt.decode(` or `jsonwebtoken.decode(` in a file whose patch has no JWT verify call (`jwt.verify(`, `jsonwebtoken.verify(`, a bare `verify(` or jose's `jwtVerify(`; other `verify(` calls such as argon2's don't count, user 2026-12-26); `algorithms` set to or containing `'none'`; or `ignoreExpiration: true`. One finding per file.

### R023: Math.random() used for a secret
An added line that assigns a value with `Math.random()` in it (`=` or `:`, also after a TypeScript type) to a name whose words mark a secret: token, secret, nonce, password, passwd, pwd, otp, salt, session, csrf, xsrf, pin or apiKey, plurals included; `key` and `code` count only after another word (`resetCode`, `apiKey`), since alone they're usually a list key or a status code. In an object with several keys, the key nearest the call is read. One finding per file.

### R024: auth check may fail open
In a file whose patch has an R002 check or a JWT verify call (user, 2026-12-26), a `catch` that returns `true`, calls `next()` (not `next(err)`) or is empty, including `.catch(() => true)` and a body on the line after `catch`. One finding per file, at an added line.

### R025: CORS open to every site with credentials
`origin: '*'` or `origin: true` together with `credentials: true`, on the same added line or in the same `cors({ … })` call written over the added lines that follow it (up to its `})`, at most 20 lines); or `Access-Control-Allow-Origin` set from the request's `Origin` header (`req.headers.origin`, `.get('origin')`, `header('Origin')`) with no `.includes(`, `.has(`, `.indexOf(` or `.test(` check on that line. One finding per file.

## Retired IDs

Never reused (until the planned renumbering to R01–R10 starts a new series):
- **R006** (CI/CD) and **R011** (infrastructure), 2026-12-03: to keep the focus on JS/TS.
- **R017** (exported signature changed), dropped before release: TypeScript's type check already catches broken callers, so it only helped plain JavaScript.
- **R003** and **R004** (migrations), **R005** (dependencies), **R009** (production configuration) and **R018** (script permission change), 2026-12-11: findings became JS/TS only, and these files are now listed for review instead.
