# Known Limitations

What PR Intelligence doesn't detect, or may flag wrongly. The analysis is deterministic and works from the PR diff only, so most limits come from what a diff can show. Rules and severities are summarized in the [README](../README.md#rules).

The tool focuses on JavaScript and TypeScript. Gaps outside that focus (other languages, YAML, shell, Dockerfiles, CI and infrastructure files) aren't limitations and aren't listed here: the non-JS checks are a basic layer that covers common forms only.

### Languages: JavaScript and TypeScript only

The rules target JavaScript and TypeScript projects. Supporting other languages (Python, PHP, Go, Ruby, Rust, Java/Kotlin, etc.) is out of scope.

- **Still in scope:** the non-code files a JS/TS project normally contains, such as `package.json`, `.env*`, YAML, shell scripts, `.envrc` and Dockerfiles, get the basic layer of checks (common forms only). CI workflows and infrastructure files are scanned for secrets and production settings only.
- **Existing checks for other languages aren't maintained.** Some are already in place, for example Python, Go, Rust, Ruby and Gradle dependency manifests (R005), Alembic migrations (R003/R004) and `os.environ` in secret detection (R007). They still run for now, but gaps in them won't be fixed. If one of them ever needs its tests changed, for any reason, the check and its tests are removed instead of updated.
- **Behaviour is designed around JS/TS rules.** Where languages disagree (for example, whether `"$name"` inside double quotes reads a variable), the JS/TS meaning wins.

### PRs with more than 300 changed files aren't analyzed

A larger PR gets an error message instead of a report, and there is no partial analysis. Every 100 files cost a request to GitHub, and GitHub's request limit is shared by everyone using the app. The number is `MAX_CHANGED_FILES` in `lib/github/constants.ts`.

### Unsafe navigation (R015)

R015 matches text on changed lines only, so:

1. **It can't tell whether a value was validated.** Any dynamic value assigned to `window.location` is flagged, even if it was checked against an allowlist elsewhere.
2. **A bare `location = url` isn't flagged.** Only `window.`/`document.`/`self.`/`top.`/`parent.`/`globalThis.` prefixed locations, `location.href =`, and `location.assign()`/`location.replace()` are matched.

### Passwords, API keys and SSH keys found by name (R007)

A password, API key or SSH keyword is reported only when it's part of a key or variable name that is **assigned a literal value**, such as `const password = "hunter2xyz";`, `DB_PASSWORD=supersecret` in `.env` or `password: "s3cr3t-value"` in YAML. In code the value must be quoted; in `.env`, config and shell files it may be unquoted. Until November 2026 any line that merely *contained* a keyword was reported, so names like `passwordHashingPatterns` were flagged as critical. Since December 2026 the named rules (`GITHUB_TOKEN`, `AWS_SECRET`, `JWT_SECRET`, `SLACK_TOKEN` and the rest) and the `*_secret` rule work the same way, so `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` in a workflow is no longer flagged.

**Not flagged, by design:**
- Identifiers, type names, imports, property reads and calls that contain a keyword (`hashPassword()`, `type PasswordMode = …`, `<input type="password" />`)
- Values that aren't literals: `process.env.X`, `$VAR`, `${…}`, `${{ secrets.X }}`, variables and calls
- TypeScript type aliases: `type client_secret = "…"`
- Values under 4 characters, and unquoted numbers in code (`password = 12345678`)
- A bare public-key line (`ssh-rsa AAAA…`). Private key blocks are still caught by their `-----BEGIN … PRIVATE KEY-----` header

**Missed:**
- **Anything after the first 300 characters of a line.** Only the first 300 characters of each added line are checked for secrets; a secret that starts after character 300 isn't detected (e.g. in a minified file). Minified and obfuscated code is out of scope, and a line that long is already beyond what a reviewer reads on screen. A quoted value cut off at 300 still counts as a value, so `api_key = "<400-character value>"` is caught
- A union type in the annotation: `const password: string | undefined = "…"`
- An SSH secret under a name that doesn't end in `ssh_key`, `ssh_passphrase` or `ssh_key_passphrase` (any case or camelCase) and doesn't contain `private_key`, e.g. `const deploy_ssh = "…"`, `SSH_KEY_B64=…` or `sshKeyValue = "…"` (accepted risk, December 2026). Names containing `private_key`, such as `PRIVATE_KEY_BASE64` or `privateKeyPem`, are still flagged. Names ending in `_secret`, such as `ssh_secret`, are still caught by the generic secret rule, and private key blocks by their header

**False alarms:**
- **Every JWT is flagged as a possible secret,** under any name, including public ones such as a Supabase anon key (`NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ…`). The app doesn't decode JWTs to check their role or expiry: a JWT it can't inspect may be a long-lived Supabase `service_role` key. The finding says "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine."
- **An unclosed quote counts as a value,** so the first line of a multi-line string, such as `const password = "abcdefg`, is flagged.
- **UI text and other harmless strings under a keyword name.** A name plus a literal is exactly what the rule looks for, so these are flagged as critical: `const PASSWORD_TOO_SHORT = "Password must be at least 8 characters";`, `"passwordRequired": "Password is required"` in a translation file, `const passwordResetPath = "/account/reset";`, `passwordLabel: "Your password"`, and template strings that don't start with `${`, such as `` `Bearer ${apiKey}` ``. This is common in frontend code.
- **A TypeScript member typed as a single string literal,** such as `passwordMode: "hashed";`, reads like an object value. A union of literals (`"plain" | "hashed"`) isn't flagged.
- **Paths and settings under a `private_key` name,** such as `privateKeyPath = "~/.ssh/id_rsa"`, are flagged, because any name containing `private_key` is (a base64-encoded key has no header to catch it by). Since December 2026, `ssh_key` names must end in the keyword, so `SSH_KEY_PATH=…`, `sshKeyPath`, `sshKeys` and `SSH_KEYGEN_ARGS` are no longer flagged, and neither is a public key assigned by name (`ssh_key: "ssh-ed25519 AAAA… u@h"`).
- **Rare:** `case "password": label = "Password";` reads like a TypeScript annotation (`password: string = …`) and is flagged.

### Secrets in comments (R007)

Since December 2026, secrets inside comments aren't flagged, by design: a comment that mentions `password = "…"` is usually an example or a note, not a live credential. Token values with a known format (`ghp_…`, `AKIA…`, private key headers) in comments are skipped too. In JS/TS files:

- **Code after a block comment on the same line is skipped too:** `/* x */ password = "…"`, or JSX `{/* note */} <Field password="…" />`.
- **A line that starts with `*` is skipped even when it's code,** such as a generator method `*items() {` or a wrapped multiplication. So is a line inside a multi-line template string that starts with `*` or `//`.
- **Lines inside a multi-line `/* … */` block that don't start with `*` are still scanned.**
- **A `//` with no space before it** (`a = 1;//password = "…"`) isn't treated as a comment, because that would cut off URLs. The line is still flagged.
- **A comment after a regex that contains a quote character** is still scanned, because the quote looks like the start of a string.

### Path keywords (R001, R014)

- **R001 and R014 match keywords at the start of a path segment.** A keyword counts when it's followed by a separator (`/`, `.`, `-`, `_`), a digit (`oauth2/`), or a camelCase capital (`AuthProvider.tsx`). A lowercase letter doesn't count, so `author.ts` and `authority/` aren't flagged.
- **Missed:**
  - a keyword in the middle of a name (`useAuth.ts`)
  - an all-caps acronym followed by a word (`SSOConfig.ts`, `AUTHProvider.ts`)
  - `AccessControl.ts`, because the keyword is `access-control`
- **Flagged, though not always sensitive:** camelCase names that start with a keyword, such as `sessionStorage.ts` or `loginIcon.svg`. This matches how `session-storage.ts` was already treated.

### Script permission changes (R018)

- GitHub's changed-file data doesn't include file modes, so R018 is a heuristic: it flags a modified file with no diff and 0 lines changed that looks runnable. That means a shell-script extension (`sh`, `bash`, `zsh`, `ksh`, `fish`, `command`) or any file under `bin/`, `scripts/`, `.husky/` or `.githooks/`. The message always says "likely".
- **Missed:** permission changes on other files, such as an extensionless script outside those folders, or a `.js` or `.py` file made executable. A permission change made together with a content change is also missed.
- **Possible false positive:** a file under those folders that GitHub reports without a diff for another reason, such as an updated binary under `bin/`.

### Blast radius

- **Files that don't count:** lockfiles, test snapshots, images and other assets, and files GitHub sends without a diff and with 0 lines changed: binaries, empty files, renames with no content change, and permission-only changes. A text file whose diff is too large to show still counts.
- **Renamed files** that also change content count only under their new path, because GitHub doesn't send the old path. A move between modules counts once.
- **Modules** are detected by folder convention (`src/auth`, `packages/ui`, …). Repos with an unusual layout may show more or fewer modules than a person would.
