# Rules

How PR Intelligence decides what to flag. Every rule is deterministic: the same diff always gives the same findings, and no AI is involved. What the rules miss or flag wrongly is in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md); why they work this way is in [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md).

## How severity works

- Each rule has one fixed severity: **low**, **medium**, **high** or **critical**.
- A file's severity is the highest among its findings, and so is the PR's. There is no numeric score.
- A file with no findings is **None**. A file that wasn't scanned (binary, no diff, or not JS/TS) is listed as **Not scanned**, never as None.

## What gets scanned

Rules run on **JavaScript and TypeScript files only**: `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`. They read the lines the PR adds or removes, not the whole repository.

Other changed files, such as config, `.env`, migrations, dependency manifests, CI workflows, infrastructure and scripts, aren't scanned. They're listed as **files to review**, with their kind and no severity, as a reminder to look at them yourself.

**Test, fixture and tool config files** get no code rules (user, 2026-12-25, S7.2-T24; config added 2026-12-31, S8-C25). Tests and fixtures are `__tests__/`, `test/`, `tests/`, `e2e/`, `fixture/`, `fixtures/`, `__fixtures__/`, `*.test.*` and `*.spec.*`: their checks, decorators and crypto calls are test data. Tool config is a known tool's `<tool>.config.<ext>` (astro, babel, commitlint, cypress, esbuild, eslint, jest, karma, lint-staged, next, nuxt, playwright, postcss, prettier, remix, rollup, storybook, stylelint, svelte, tailwind, tsup, vite, vitest, vue, webpack), `.*rc` files, `tsconfig*.json` and `Dockerfile`; any other `name.config.ts`, such as `src/app.config.ts`, is app code and is scanned. R03 still runs in all of them, since a real token there is still leaked; it checks only token formats everywhere (S8-C12). Path rules (R01, R05, R08) work as before. Review size, blast radius and Ask Claude skip the same files (one definition, `lib/diff/util/file-kind.ts`).

## Rules in use

| Rule | Flags | Severity | Looks at | OWASP Top 10:2025 | CWE |
|------|-------|----------|----------|-------------------|-----|
| R01 | Authentication files modified | low | Path | A07 (points at code to review) | — |
| R02 | Authentication check potentially removed | high | Code | A01 Broken Access Control | CWE-862, CWE-285 |
| R03 | Private key or API token | critical | Code | A07 Authentication Failures; A04 for keys | CWE-798, CWE-321 |
| R05 | Test files removed | medium | Path | — | — |
| R06 | Insecure crypto algorithm | high | Code | A04 Cryptographic Failures | CWE-327, CWE-328 |
| R07 | Password hashing changed | medium | Code | A04 (points at code to review) | CWE-916 |
| R08 | Security-sensitive path modified | low | Path | A04, A07 (points at code to review) | — |
| R09 | Unsafe navigation: `window.location` set from a dynamic value | high | Code | A05 Injection | CWE-79 |
| R10 | Dangerous code execution or DOM sink | high | Code | A05 Injection | CWE-95, CWE-79, CWE-78 |
| R11 | Hard-coded OAuth `state` or `nonce` | medium | Code | A07 Authentication Failures | CWE-352 |
| R12 | SQL built from strings | high | Code | A05 Injection | CWE-89 |
| R13 | TLS certificate checks turned off | high | Code | A04 Cryptographic Failures | CWE-295 |
| R14 | JWT not verified | high | Code | A07 Authentication Failures | CWE-347 |
| R15 | `Math.random()` used for a secret | medium | Code | A04 Cryptographic Failures | CWE-338 |
| R16 | Auth check may fail open | high | Code | A10 Mishandling of Exceptional Conditions | CWE-636 |
| R17 | CORS open to every site with credentials | medium | Code | A01 Broken Access Control | CWE-942 |

The rule table lives in `lib/diff/util/risk-scoring.ts`.

The OWASP and CWE columns say which weakness each finding relates to (user, 2026-12-25). They're our own mapping, not an official OWASP list, and not a claim to cover the OWASP Top 10: the rules touch 5 of the 10 categories (A01, A04, A05, A07, A10), each through a few line-level patterns, and a rule covers only part of its category. "Points at code to review" means the rule flags a place worth a look, not a weakness in itself. R04 and R05 are about the review, not a weakness.

### R01: authentication files modified
A changed file whose path has an auth keyword at the start of a folder or file name, such as `auth/`, `login.ts`, `session/`, `permissions/`, `sign-in/` or `AuthProvider.tsx`. Since December 2026 (S7-T39) it also matches a keyword in a Next.js route group (`app/(auth)/page.tsx`) and a camelCase word mid-name (`useAuth.ts`, `getSession.ts`). `author.ts` isn't flagged.

### R02: authentication check potentially removed
A permission check such as `if (!user.hasPermission(…))` or `if (user.isAdmin…)` that the PR removes. Since December 2026 (S7-T39) this includes checks with optional chaining (`if (!user?.isAdmin)`) and login checks (`if (!session?.user)`, `if (!this.isLoggedIn())`). If the check is only changed, the finding says so instead. Since December 2026 (S7.2-T14) this also covers calls to permission, role and access checks by common names (`hasAnyPermission`, `hasRole`, `isAllowed`, `isAbleToAccess`, `canAccess`, `checkPermissions`, `requireAuth`, a bare `authorize(…)`, Oso's `oso.authorize`, CASL's `ability.can`, Casbin's `enforcer.enforce` and similar), route decorators that guard a handler or open it to everyone (`@UseGuards`, `@Roles`, `@Authorize`, `@Public`), and removing a `throw new UnauthorizedException(…)` or `ForbiddenException` (or `…Error`) when the file has fewer of them afterwards. Adding such a throw isn't flagged. Since S7.2-T15 each removed check is its own finding, with its line in the old file; a check edited in place is one "changed" finding at its new line; checks that are only added aren't flagged, except a decorator that opens a route to everyone (`@Public()` and the like), reported as "route made public".

### R03: secrets
- **Known token formats only (S8-C12):** private key headers (`-----BEGIN … PRIVATE KEY-----`), AWS access keys (`AKIA…`), GitHub tokens (`ghp_…`, `github_pat_…`), Slack tokens (`xox…`), live Stripe keys (`sk_live_…`), JWTs (`eyJ….eyJ…`), OpenAI keys (`sk-proj-…` and other `sk-` keys with 40 or more characters after the prefix, or a legacy `sk-` + 48), Anthropic keys (`sk-ant-…` with 80 or more after the prefix), Google API keys (`AIza` + 35), GitLab access tokens (`glpat-` + 20 or more), npm tokens (`npm_` + 36) and SendGrid keys (`SG.` + 22 + `.` + 43).
- **Names don't count:** a secret-sounding name given a hard-coded value (`const password = "hunter2xyz";`) gives no finding; those checks caused most of R03's false alarms. "Ask Claude" still uses them to keep such lines out of its prompt.
- Comments are skipped.
- The same in every file, test and fixture files included.

### R05: test files removed
A deleted file in a test folder (`__tests__/`, `test/`, `tests/`, `e2e/`) or named `*.test.*` or `*.spec.*`.

### R06: insecure crypto algorithm
An added line using a weak algorithm or mode: MD5, SHA-1, DES, 3DES or ECB. One finding per file, at the first matching line that isn't an import, re-export or `require` line; if every match is one, the finding stays on the first. Type-only imports and re-exports (`import type …`, or every name marked `type`) are ignored.

### R07: password hashing changed
An added line that uses a password-hashing library or function: bcrypt, argon2, scrypt or PBKDF2. One finding per file, at the first matching line that isn't an import, re-export or `require` line; if every match is one, the finding stays on the first. Type-only imports and re-exports (`import type …`, or every name marked `type`) are ignored.

### R08: security-sensitive path modified
A changed file whose path has a security keyword at the start of a folder or file name, such as `security/`, `crypto/`, `cryptography/` or `encryption/`.

### R09: unsafe navigation
A write to `window.location` (`=`, `.href =`, `.assign()`, `.replace()`) whose value isn't a plain relative or `http(s)` string, because a `javascript:` URL can run script in the visitor's browser. A bare `location = value` (S8-C10) is flagged only when the value comes from a source an attacker controls: `decodeURIComponent(`, `decodeURI(`, `location.hash`, `.search` or `.href`, `new URLSearchParams(…).get(` or `searchParams.get(`, `document.referrer`, `document.URL` or `window.name`, on the same line or one step back (a variable assigned from one earlier in the file's patch).

### R10: dangerous code execution or DOM sink
New `eval(…)`, `new Function(…)`, `innerHTML`/`outerHTML` writes, `document.write(…)`, or a shell command run with `exec`/`execSync` from `child_process`. One finding per file, at the first matching line that isn't an import, re-export or `require` line; if every match is one, the finding stays on the first. Type-only imports and re-exports (`import type …`, or every name marked `type`) are ignored. So a `child_process` import alone still flags the file.

### R11: hard-coded OAuth state or nonce
An added line with `state=` or `nonce=` followed by a fixed value (letters, digits, `-`, `_`; not `${…}` or a variable), on a line that also has `client_id=`, `redirect_uri=` or `response_type=`. A fixed `state` removes OAuth's login-CSRF protection, and a fixed `nonce` removes OpenID Connect's replay protection. One finding per file, at the first matching line. It doesn't check whether `state` is verified on the callback.

### R12: SQL built from strings
A call to `query(`, `execute(`, `raw(`, `unsafe(`, `$queryRawUnsafe(` or `$executeRawUnsafe(` (bare or as a method) whose SQL text starts with `SELECT`, `INSERT`, `UPDATE` or `DELETE` (any case) and is either a template literal with `${…}` or a quoted string followed by `+`. Tagged templates (`` sql`…` ``, `` Prisma.sql`…` ``) and `?` or `$1` placeholders aren't flagged. One finding per file.

### R13: TLS certificate checks turned off
`rejectUnauthorized` or `strictSSL` set to a literal `false`; `NODE_TLS_REJECT_UNAUTHORIZED` set to `0` (not compared); or `insecure: true` inside an `Agent({…})` on the same line. One finding per file.

### R14: JWT not verified
`jwt.decode(` or `jsonwebtoken.decode(` in a file whose patch has no JWT verify call (`jwt.verify(`, `jsonwebtoken.verify(`, a bare `verify(` or jose's `jwtVerify(`; other `verify(` calls such as argon2's don't count, user 2026-12-26); `algorithms` set to or containing `'none'`; or `ignoreExpiration: true`. One finding per file.

### R15: Math.random() used for a secret
An added line that assigns a value with `Math.random()` in it (`=` or `:`, also after a TypeScript type) to a name whose words mark a secret: token, secret, nonce, password, passwd, pwd, otp, salt, session, csrf, xsrf, pin or apiKey, plurals included; `key` and `code` count only after another word (`resetCode`, `apiKey`), since alone they're usually a list key or a status code. In an object with several keys, the key nearest the call is read. One finding per file.

### R16: auth check may fail open
In a file whose patch has an R02 check or a JWT verify call (user, 2026-12-26), a `catch` that returns `true`, calls `next()` (not `next(err)`) or is empty, including `.catch(() => true)` and a body on the line after `catch`. One finding per file, at an added line.

### R17: CORS open to every site with credentials
`origin: '*'` or `origin: true` together with `credentials: true`, on the same added line or in the same `cors({ … })` call written over the added lines that follow it (up to its `})`, at most 20 lines); or `Access-Control-Allow-Origin` set from the request's `Origin` header (`req.headers.origin`, `.get('origin')`, `header('Origin')`) with no `.includes(`, `.has(`, `.indexOf(` or `.test(` check on that line. One finding per file.

## Retired IDs

The rules were renumbered R01–R17 on 2026-12-28, in their old order, so the numbering has no gaps. Saved data from before (rule-eval cases, AI-eval runs) keeps the old IDs, read through `lib/diff/util/legacy-rule-ids.ts`.

| New | Old | New | Old | New | Old |
|-----|-----|-----|-----|-----|-----|
| R01 | R001 | R07 | R013 | R13 | R021 |
| R02 | R002 | R08 | R014 | R14 | R022 |
| R03 | R007 | R09 | R015 | R15 | R023 |
| R04 | R008 | R10 | R016 | R16 | R024 |
| R05 | R010 | R11 | R019 | R17 | R025 |
| R06 | R012 | R12 | R020 | | |

Old IDs of rules that no longer exist, never reused:
- **R04** (old **R008**, review size): retired on 2026-12-31 (the user, S8-C19). A big PR takes more effort to review but isn't riskier, so size is no longer a finding: it's the summary's "Review size" tile (Small 1–99 counted JS/TS lines, Medium 100–199, Large 200–400, Very large over 400, no band at 0) and counts in no severity or total.
- **R006** (CI/CD) and **R011** (infrastructure): dropped to keep the focus on JS/TS.
- **R017** (exported signature changed), dropped before release: TypeScript's type check already catches broken callers, so it only helped plain JavaScript.
- **R003** and **R004** (migrations), **R005** (dependencies), **R009** (production configuration) and **R018** (script permission change): findings became JS/TS only, and these files are now listed for review instead.
