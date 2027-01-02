# Known Limitations

What PR Intelligence misses or flags wrongly. The analysis is deterministic and reads the PR diff only, so most limits come from what a diff can show. Rules and severities: [RULES.md](RULES.md).

Only JavaScript and TypeScript files are scanned. Other changed files (config, `.env`, YAML, shell, Dockerfiles, migrations, manifests, CI, infrastructure) are listed for a human to look at, so what they contain isn't listed here. Code rules don't run on test and fixture files, and comments aren't stripped for code rules, so a comment that quotes a flagged line is flagged too.

### Whole PR

- **Tool config is a fixed list of tools:** a `name.config.ts` from a tool not on the list in RULES.md (drizzle, sentry, metro and so on) counts as app code: it's scanned, counted in review size and can go to Claude. A file called `auth.config.ts` shows as Backend.
- **`.envrc` is listed as Config, not Env:** it can hold secrets like a `.env` file, but it's grouped with the rc files.
- **Over 300 changed files:** no report and no partial analysis (`MAX_CHANGED_FILES` in `lib/github/constants.ts`).

### R01, R06: path keywords

- **R01 is to be reimplemented.** It was built for the proof of concept and judges a file by its path, not by what the change does. The rework should fix:
  - **Any edit in an auth-named file is flagged,** however harmless: a validation message in `sign-up/messages.ts`, a redirect to `/` in `LogoutButton.tsx`, a `?next=` redirect in `sign-in/redirect.ts` that R07 already reports (rule-eval cases `clean-password-message`, `clean-relative-redirect`, `redirect-from-query`).
  - **Auth code outside an auth-named file isn't flagged at all,** e.g. a session or token check added to `middleware.ts` or an API handler.
  - **camelCase names that only contain a keyword are flagged:** `sessionStorage.ts` (rule-eval case `clean-session-storage-helper`), `loginIcon.tsx`.
  - **Keywords it can't see are missed:** an all-caps acronym before a word (`SSOConfig.ts`, `AUTHProvider.ts`) and `AccessControl.ts`.
  - **Test files count too:** a test in an auth-named path, such as a removed `e2e/login.spec.ts`, gets an R01 finding.
  - **It doesn't say what changed:** one finding per file with no line, so the reviewer has to find the auth part themselves.
  - **It repeats the code rules:** a file already flagged for what it does (R02, R07, R09, R12, R14) gets an R01 finding too.
- A keyword counts at the start of a path segment, followed by a separator, a digit or a camelCase capital, so `author.ts` isn't flagged.
- **Misses:** an all-caps acronym before a word (`SSOConfig.ts`, `AUTHProvider.ts`), `AccessControl.ts`, and for R06 only, route groups and mid-name words (`app/(security)/`, `useSecurity.ts`).
- **False alarms:** camelCase names with a keyword (`sessionStorage.ts`, `loginIcon.tsx`); accepted by the user.

### R02: removed permission checks

- **It can't tell whether access stays the same.** Checks added elsewhere, database ACLs or config outside the diff may keep it the same; a reviewer decides.
- **Counting:** each removed check is its own finding (a refactor removing 20 shows 20). An edit in place is one "changed" finding only within one hunk and one pattern. Added-only checks aren't flagged, except a decorator that opens a route to everyone (`@Public()`, `@AllowAnonymous()`, `@SkipAuth()`). A check moved to another file is flagged where it left.
- **Misses:**
  - Names outside the list (`mayEdit(…)`, `hasPermissionTo(…)`), other casings (`has_permission`), and on purpose `canRead`/`canWrite`, `validate…` and `x.authorize(` other than `oso.authorize(`. Casbin only as `enforcer.enforce(`.
  - Throws other than `Unauthorized`/`Forbidden` + `Exception`/`Error` (`res.status(403)`, `createError(401)`, `AccessDeniedException`, …), and a bare `@Public`.
  - A decorator after another on the same line, and policy files (`.polar`, Casbin `.conf`/CSV).
- **False alarms:** any removed `if (!session…)`, even a non-login session; a bare `authorize(` that fetches a token.

### R03: secrets

- **Token formats only:** a hard-coded secret with no known format is missed, whatever its name: `const password = "hunter2xyz"`, `JWT_SECRET = "…"`, a database password, any vendor's key not in the list (RULES.md R03). Twilio IDs aren't checked.
- **Minimum lengths:** OpenAI and Anthropic don't publish key lengths, so R03 uses floors (40 and 80 characters after the prefix); a shorter real key would be missed.
- **Misses:** anything after a line's first 300 characters.
- **False alarms:** every JWT, including public ones such as a Supabase anon key.
- **Comment handling:** code after a `/* … */` on the same line and lines starting with `*` (generator methods) are skipped; lines inside a `/* */` block not starting with `*`, `//` with no space before it, and comments after a regex containing a quote are still scanned.

### Review size and largest file

- A line moved within a block, or changed only in spaces inside a string, counts 0 lines.
- A file GitHub sends without a diff (very large changes) counts 0, so it can't be the largest file.

### R04: weak hashing

- Every MD5 or SHA-1 call is flagged, even for ETags, cache keys or checksums. The rule can't tell what a hash is for, and names don't reliably say, so this is accepted with no fix planned.

### R07: unsafe navigation

- Any dynamic value assigned to a prefixed location (`window.location =`, `location.href =`, `.assign()`, `.replace()`) is flagged, even if validated elsewhere.
- **Misses:** a bare `location = url` whose value doesn't come from a listed source, or comes from one more than one step back (`const a = decodeURIComponent(h); const b = a; location = b`).

### R09: hard-coded OAuth state or nonce

- **It can't tell whether `state` is checked on the callback,** which is the more common flaw; that needs the callback handler, usually in another file.
- **Misses:** `state` in an object (`{ state: 'abc' }`, `URLSearchParams({ state: 'x' })`), a URL built over several lines, a fixed value kept in a constant or config, `&amp;state=` in HTML-escaped strings, a `URLSearchParams` string without `?` or `&` before `state`, and a value with a percent-escape (`abc%20def`).
- **False alarms:** end-to-end tests outside our test paths, such as `playwright/*.e2e.ts`, which aren't treated as test files.

### R10: SQL built from strings

- **Misses:** SQL starting on the line after the call, SQL built into a variable first, `query({ text })`, SQL that isn't the first argument or isn't first in a concatenation, and statements starting with `WITH`, `MERGE`, `REPLACE` or `CALL`.
- **False alarms:** a safe `${…}` (a constant table name, a generated `$1, $2…` list) and plain-English "Select …"/"Update …" text passed to `query(`.

### R11: TLS certificate checks turned off

- **Only literal values:** `rejectUnauthorized: !isDev`, a variable holding `false` or an env-driven value isn't flagged; a literal off inside a dev-only branch is, on purpose.
- **Misses:** a key and value on different lines, `checkServerIdentity: () => undefined`, `insecure: true` outside an `Agent(` call on that line (`new HttpsAgent({ insecure: true })`), and the setting in `.env` or `package.json` scripts (not JS/TS).

### R12: JWT not verified

- **Patch only:** a verify elsewhere in the file, outside the changed hunks, doesn't count, so `decode(` can be flagged in a file that verifies. A bare `verify(` that isn't jsonwebtoken's still counts.
- **Misses:** `decode` imported by name (`import { decode } from 'jsonwebtoken'`), jose's `decodeJwt(`, and options or algorithm lists split over lines. Client-side `jwtDecode()` isn't flagged, on purpose.
- **False alarms:** `algorithm: 'none'` outside JWT code, such as a compression or cache option.

### R13: Math.random() used for a secret

- **Misses:** `Math.random()` on a later line than the name, inside a helper (`token = randomString()`), after a ternary's `:`, and names that don't contain a secret word.
- **False alarms:** measurements named after a secret (`sessionTimeout`, `tokenTtl`, `saltRounds`) and keys or codes after another word (`rowKey`, `itemKey`, `zipCode`, `errorCode`).

### R14: auth check may fail open

- **Only the first code line of a catch counts,** so `logger.warn(err); return true` is missed, as is a one-line catch with several statements.
- **Misses:** other fail-open forms (`return undefined`, `return { allowed: true }`, `res.send()`, `.catch(() => null)`, `res.locals.allowed = true`, a fallback role), a body emptied by removed lines, a `catch {` line outside the hunk's context, and files whose only check is a custom name.
- **False alarms:** any empty or `return true` catch in a file whose patch has an auth check, even one not around the check.

### R15: CORS open to every site with credentials

- **Misses:** options passed in a variable (`cors(corsOptions)`) or set on unchanged lines, options objects that aren't in a `cors(` call (socket.io, Fastify plugins), origin callbacks, and an Origin check on a line before the header is set.
- **False alarms:** a reflected `Origin` already checked against an allow-list on an earlier line, and a reflected `Origin` without credentials, which is flagged too.

### Blast radius

- Lockfiles, snapshots, assets, binaries, empty files, pure renames and permission-only changes don't count.
- A renamed file counts only under its new path. Modules come from folder conventions (`src/auth`, `packages/ui`), so unusual layouts may show more or fewer.
