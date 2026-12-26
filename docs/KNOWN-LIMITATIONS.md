# Known Limitations

What PR Intelligence doesn't detect, or may flag wrongly. The analysis is deterministic and works from the PR diff only, so most limits come from what a diff can show. Rules and severities are described in [RULES.md](RULES.md).

Findings come from JavaScript and TypeScript files only. Other changed files (config, `.env`, YAML, shell, Dockerfiles, migrations, dependency manifests, CI and infrastructure) aren't scanned at all: they're listed for a human to look at, so what they contain isn't a limitation and isn't listed here. A secret committed in a `.env` or YAML file isn't flagged, by design.

### PRs with more than 300 changed files aren't analyzed

A larger PR gets an error message instead of a report, and there is no partial analysis. Every 100 files cost a request to GitHub, and GitHub's request limit is shared by everyone using the app. The number is `MAX_CHANGED_FILES` in `lib/github/constants.ts`.

### Unsafe navigation (R015)

R015 matches text on changed lines only, so:

1. **It can't tell whether a value was validated.** Any dynamic value assigned to `window.location` is flagged, even if it was checked against an allowlist elsewhere.
2. **A bare `location = url` isn't flagged.** Only `window.`/`document.`/`self.`/`top.`/`parent.`/`globalThis.` prefixed locations, `location.href =`, and `location.assign()`/`location.replace()` are matched.

### Removed permission checks (R002)

- **It can't tell whether access stays the same** (user, 2026-12-25). R002 reports each removed or changed check; it can't tell whether checks added elsewhere (e.g. decorators) grant the same access, and the effective permissions often depend on data and config outside the diff (database ACLs, per-user rules). Deciding that needs a human reviewer.
- **Any removed `if (!session…)` is flagged**, as a removed login check, even when the session isn't a login session (a database or editor session, say). `if (!sessionId)` isn't flagged.
- **Each check is its own finding (since S7.2-T15)**, so a refactor that removes 20 checks from one file shows 20. A removed throw within 3 lines below a removed check counts as part of it; a condition spread over several lines whose check is more than 3 lines above the throw counts twice, and two check calls on separate lines of one condition count as two.
- **An edit in place is one "changed" finding** only when the old and new lines are in the same hunk and match the same pattern; an edit split across hunks reads as removed, and a removed check plus an unrelated new check of the same pattern in one hunk reads as one "changed".
- **Moved checks cancel copy by copy:** when several identical lines are moved and some are removed, the first copies in the patch count as moved.
- **Names outside the list aren't seen**, such as a project's own `mayEdit(…)` or `holds(…)`, or a name that only starts with `hasPermission` (`hasPermissionTo('edit')`). Matching is case-sensitive, so snake_case and other casings (`has_permission`, `HASPERMISSION`) aren't seen either.
- **Names left out on purpose**, because they also name non-auth code: `canRead`/`canWrite`/`canExecute`, `validate…`, and `x.authorize(` other than `oso.authorize(`. A bare `authorize(` still also matches token fetching. Casbin is seen only on an object named `…enforcer` (`enforcer.enforce(`), not the short `e.enforce(` from its docs; Oso only on an object named `oso`.
- **Checks that are only added aren't flagged** (user, 2026-12-24), except a decorator that opens a route to everyone (`@Public()`, `@AllowAnonymous()`, `@SkipAuth()`), reported as removed ("route made public"). Removing such a decorator isn't flagged, since it makes the route stricter.
- **Only these throws count as a check:** `Unauthorized`/`Forbidden` + `Exception`/`Error`. `UnauthorizedHttpException`, `AccessDeniedException`, `PermissionDeniedError`, `NotAuthorizedError`, the British `Unauthorised…`, `createError(401)`, `res.status(403)` and `new HttpException(…, 401)` aren't seen. A bare `@Public` with no parentheses isn't seen either.
- **A check moved to another file** is flagged in the file it left, for a reviewer to confirm the move. Throws edited in place don't flag. When a file both edits some throws and drops one, the line shown can be an edited throw rather than the dropped one; the finding itself is still right.
- **A decorator after another on the same line isn't seen** (`@Get(':id') @UseGuards(AuthGuard)`): decorators are matched only at the start of a line (S7.2-T24).
- **Policy files aren't scanned** (`.polar`, Casbin's `.conf` and CSV), so loosening a rule there isn't seen.

### Weak hashing (R012)

- **Every MD5 or SHA-1 call is flagged, whatever it's for.** A SHA-1 used for an ETag or a cache key isn't a security problem, but the rule can't tell what the hash protects.

### Test and fixture files (R007, code rules)

- **A hard-coded password in a test file isn't flagged.** In test and fixture files R007 checks known token formats only, not secret-sounding names, so `const password = 'realProdPassword'` in a test isn't reported (S7.2-T24). An eval of this is planned for v0.8 (S8-C4).
- **Code rules don't run on test and fixture files**, so a test that disables auth or uses `eval` isn't flagged.

### Passwords, API keys and SSH keys found by name (R007)

A password, API key or SSH keyword is reported only when it's part of a key or variable name that is **assigned a literal value**, such as `const password = "hunter2xyz";`. The value must be quoted. Until November 2026 any line that merely *contained* a keyword was reported, so names like `passwordHashingPatterns` were flagged as critical. Since December 2026 the named rules (`GITHUB_TOKEN`, `AWS_SECRET`, `JWT_SECRET`, `SLACK_TOKEN` and the rest) and the `*_secret` rule work the same way.

**Not flagged, by design:**
- Identifiers, type names, imports, property reads and calls that contain a keyword (`hashPassword()`, `type PasswordMode = …`, `<input type="password" />`)
- Values that aren't literals: `process.env.X`, template strings starting with `${`, variables and calls
- TypeScript type aliases: `type client_secret = "…"`
- Values under 4 characters, and unquoted numbers in code (`password = 12345678`)
- A bare public-key line (`ssh-rsa AAAA…`). Private key blocks are still caught by their `-----BEGIN … PRIVATE KEY-----` header

**Missed:**
- **Anything after the first 300 characters of a line.** Only the first 300 characters of each added line are checked for secrets; a secret that starts after character 300 isn't detected (e.g. in a minified file). Minified and obfuscated code is out of scope, and a line that long is already beyond what a reviewer reads on screen. A quoted value cut off at 300 still counts as a value, so `api_key = "<400-character value>"` is caught
- A union type in the annotation: `const password: string | undefined = "…"`
- An SSH secret under a name that doesn't end in `ssh_key`, `ssh_passphrase` or `ssh_key_passphrase` (any case or camelCase) and doesn't contain `private_key`, e.g. `const deploy_ssh = "…"` or `sshKeyValue = "…"` (accepted risk, December 2026). Names containing `private_key`, such as `PRIVATE_KEY_BASE64` or `privateKeyPem`, are still flagged. Names ending in `_secret`, such as `ssh_secret`, are still caught by the generic secret rule, and private key blocks by their header

**False alarms:**
- **Every JWT is flagged as a possible secret,** under any name, including public ones such as a Supabase anon key (`const supabaseAnonKey = "eyJ…"`). The app doesn't decode JWTs to check their role or expiry: a JWT it can't inspect may be a long-lived Supabase `service_role` key. The finding says "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine."
- **An unclosed quote counts as a value,** so the first line of a multi-line string, such as `const password = "abcdefg`, is flagged.
- **UI text and other harmless strings under a keyword name.** A name plus a literal is exactly what the rule looks for, so these are flagged as critical: `const PASSWORD_TOO_SHORT = "Password must be at least 8 characters";`, `passwordRequired: "Password is required"` in a translation object, `const passwordResetPath = "/account/reset";`, `passwordLabel: "Your password"`, and template strings that don't start with `${`, such as ``const apiKey = `Bearer ${token}`;``. This is common in frontend code.
- **A TypeScript member typed as a single string literal,** such as `passwordMode: "hashed";`, reads like an object value. A union of literals (`"plain" | "hashed"`) isn't flagged.
- **Paths and settings under a `private_key` name,** such as `privateKeyPath = "~/.ssh/id_rsa"`, are flagged, because any name containing `private_key` is (a base64-encoded key has no header to catch it by). Since December 2026, `ssh_key` names must end in the keyword, so `SSH_KEY_PATH`, `sshKeyPath`, `sshKeys` and `SSH_KEYGEN_ARGS` are no longer flagged, and neither is a public key assigned by name (`ssh_key: "ssh-ed25519 AAAA… u@h"`).
- **Rare:** `case "password": label = "Password";` reads like a TypeScript annotation (`password: string = …`) and is flagged.

### Secrets in comments (R007)

Since December 2026, secrets inside comments aren't flagged, by design: a comment that mentions `password = "…"` is usually an example or a note, not a live credential. Token values with a known format (`ghp_…`, `AKIA…`, private key headers) in comments are skipped too. In JS/TS files:

- **Code after a block comment on the same line is skipped too:** `/* x */ password = "…"`, or JSX `{/* note */} <Field password="…" />`.
- **A line that starts with `*` is skipped even when it's code,** such as a generator method `*items() {` or a wrapped multiplication. So is a line inside a multi-line template string that starts with `*` or `//`.
- **Lines inside a multi-line `/* … */` block that don't start with `*` are still scanned.**
- **A `//` with no space before it** (`a = 1;//password = "…"`) isn't treated as a comment, because that would cut off URLs. The line is still flagged.
- **A comment after a regex that contains a quote character** is still scanned, because the quote looks like the start of a string.

### Path keywords (R001, R014)

- **R001 and R014 look at JS/TS files only** (since December 2026); a non-JS/TS file in an `auth/` or `security/` folder is listed for review instead.
- **R001 and R014 match keywords at the start of a path segment.** A keyword counts when it's followed by a separator (`/`, `.`, `-`, `_`), a digit (`oauth2/`), or a camelCase capital (`AuthProvider.tsx`). A lowercase letter doesn't count, so `author.ts` and `authority/` aren't flagged.
- **R001 also matches a keyword in a route group (`app/(auth)/`) and a camelCase word mid-name (`useAuth.ts`)** since December 2026. R014 doesn't: `useSecurity.ts` and `app/(security)/` are missed.
- **Missed:**
  - an all-caps acronym followed by a word (`SSOConfig.ts`, `AUTHProvider.ts`)
  - `AccessControl.ts`, because the keyword is `access-control`
- **Flagged, though not always sensitive:** camelCase names with a keyword at the start or mid-name, such as `sessionStorage.ts`, `useSessionStorage.ts` or `loginIcon.tsx`. The user accepted these false alarms for the mid-name matches (2026-12-18); in the rule scoring set R001's precision is 60% (4 false alarms of 10) at 100% recall.

### Review size (R008) and the largest file

- **A line moved within a block of changes counts 0 lines.** A removed line and an added line in the same block that are equal once spaces, quote style, semicolons and trailing commas are ignored count as formatting, wherever they sit in the block. So swapping `validateInput(req)` and `saveToDb(req)` counts 0 lines instead of 2.
- **Spaces inside a string are ignored too,** so changing `'a b'` to `'ab'` counts as formatting.
- **A very large file can count 0 lines.** GitHub leaves out the diff for very large changes, and a file without a diff isn't counted, so one huge JS/TS change can show no review size and no largest file.

### Blast radius

- **Files that don't count:** lockfiles, test snapshots, images and other assets, and files GitHub sends without a diff and with 0 lines changed: binaries, empty files, renames with no content change, and permission-only changes. A text file whose diff is too large to show still counts.
- **Renamed files** that also change content count only under their new path, because GitHub doesn't send the old path. A move between modules counts once.
- **Modules** are detected by folder convention (`src/auth`, `packages/ui`, …). Repos with an unusual layout may show more or fewer modules than a person would.
