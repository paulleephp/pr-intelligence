# Polish day: Task Briefs

Sprint 5 (renumbered 2026-11-27: polish day grew into its own sprint). Small fixes found by the user before Sprint 7's AI work. Branch from `origin/sprint-5`; PRs target `sprint-5`. PR titles: `[<id>] P<n>: <summary>`.

## P1. R007 flags identifiers that only contain "password" (backend, S) — merged (#34, 2026-11-27)
**Role:** Coder (backend)
**Found on:** https://github.com/paulleephp/pr-intelligence/pull/26. The PR is reported as critical R007 ("password") for this added line in a type definition, which holds no secret:

```ts
  | "passwordHashingPatterns"
```

**Cause (for orientation; confirm it):** in `lib/diff/secret.ts`, the `password`, `apiKey` and `ssh` scans (`findNameMatch`) flag any added line whose lowercase text *contains* a keyword from `PASSWORD_PATTERNS`, `API_KEY_PATTERNS` or `SSH_PATTERNS` (`lib/diff/constants/patterns.ts`). There is no check that a value is assigned. So any identifier, string or type name containing `password`, `ssh`, `api_key`, … is reported as a critical secret.

**Scope**
- Flag a keyword line only when it looks like a secret being set: the keyword names a key or variable that is assigned a literal value (`=`, `:`, `:=`; quoted value in code, quoted or unquoted in `.env`/config/shell files, as the `secret` scan already distinguishes with `fileKind`).
- Don't flag: identifiers, type names, string literals, imports, property reads or function calls that merely contain a keyword, and assignments from a non-literal (a variable, `process.env.X`, a function call).
- Keep the existing `secret` (name and value) rules, `LOW_RISK_LINE` and test-path skipping as they are. Severity stays critical.
- If the keyword lists themselves are too broad (e.g. `ssh` as a bare substring), say so in the PR and propose a narrower form; don't change them silently.

**Acceptance**
- Not flagged:
  - `  | "passwordHashingPatterns"`
  - `type Keys = "password" | "apiKey";`
  - `const passwordHash = await bcrypt.hash(input, 10);`
  - `const password = process.env.DB_PASSWORD;`
  - `import { sshConfig } from "./ssh";`
  - `if (!user.password) return;`
  - `<input type="password" />`
- Flagged (R007, critical):
  - `const password = "hunter2xyz";`
  - `DB_PASSWORD=supersecret` in `.env`
  - `password: "s3cr3t-value"` in a config object
  - `apiKey = "abcd1234efgh5678"`
- `npm run check`, `npx tsc --noEmit` and existing tests pass. If existing tests pinned the old over-matching, list them in the PR for kimchi; don't edit test files.

**Decided in PR #34:**
- A name right after `type ` is skipped, so type aliases such as `type PasswordMode = "plain" | "hashed"` aren't flagged.
- Go's `:=` counts as an assignment. (Later, user decision: JS/TS syntax only, Go isn't a focus, so the Go cases aren't pinned in the P1 tests, #40.)
- No longer flagged (for KNOWN-LIMITATIONS): a bare public-key line (`ssh-rsa AAAA…`; private key blocks are still caught), unquoted numbers in code (`password = 12345678`), and values under 4 characters.
- Bare `ssh` is too broad (`sshHost: "build.acme.io"` is still critical): approved as P2.

**Review (banh-mi, changes requested, approved by the user):**
- Must fix: typed declarations (`const password: string = "…"`) are no longer flagged; a regex backtracking slowdown (one crafted 8 KB line: 8.2 s vs 0.2 s before; one-token fix verified by banh-mi).
- Optional: interface members (`passwordMode: "plain" | "hashed"`) were flagged; `["password"]: "…"` keys and `??=` / `||=` were no longer flagged. All fixed in the merged PR: a union of literals is skipped by `NOT_UNION` (kimchi pins it in the P1 tests). A single-literal member (`passwordMode: "hashed";`) is still flagged, since a regex can't tell it from an object value.
- Confirmed unchanged: quoted keys in JSON and JS, YAML `password: value`, unquoted values in `.env`, shell and config files are still flagged.

**Re-review (banh-mi, approved at `d6f0ee2`):** all four items fixed (typed declarations, the anchor fix, `["password"]` keys, `??=` / `||=`). The generic `*_secret` rule is slower on long lines repeating `_secret` (28 s per 8 KB line vs 7.8 s at base); P5's 300-character limit bounds it. Optional, not done: `export X="…" | tee` is no longer flagged.

**Docs (mochi):** update `docs/KNOWN-LIMITATIONS.md` (R007) once merged. Besides the decided list above:
- No longer flagged: Dockerfile's legacy `ENV DB_PASSWORD value` (space, no `=`); a hyphen after the keyword (YAML `password-prod: value`; plain `password: value` is still flagged); an unquoted shell flag followed by more arguments (`mysql --password=hunter2xyz db`; a quoted value is still flagged); a union type in the annotation (`const password: string | undefined = "…"`).
- Rare false alarms from the Go `name type =` form: `case "password": label = "Password";` and comments such as `// the password field = "…"`.

**Tester follow-up:** kimchi adds the acceptance cases to the R007 tests.

## P2. Narrow the `ssh` keyword in R007 (backend, S) — merged (#41)
**Order:** after PR #34 merges (same files). boba may bundle it with P5 or do it right after; separate PRs are preferred.
**Scope:** in `SSH_PATTERNS` (`lib/diff/constants/patterns.ts`), drop bare `ssh`, `ssh-rsa` and `ssh-ed25519` (public key prefixes); add `ssh_key`, `ssh_private_key`, `ssh_passphrase` and their joined camelCase forms `sshkey`, `sshprivatekey`, `sshpassphrase` (matched lowercased, as `apikey` already is, so `sshKey`, `sshPrivateKey`, `sshPassphrase` are flagged); keep `private_key`, `private.key`. Drop `openssh` too (user decision, via banh-mi: `opensshVersion = "9.6p1"` was critical; OpenSSH private keys are caught by `PRIVATE_KEY`). Private key blocks stay caught by the `PRIVATE_KEY` value rule.
**Acceptance:**
- Not flagged (each is critical today): `sshHost: "build.acme.io"`, `sshPort: "2222"`, `sshUser = "deploy"`; a public-key line ending in a single `=` (ssh-keygen's default 3072-bit RSA) in YAML or `.env`: `  - ssh-rsa AAAAB3…Q= deploy@host` in `cloud-init.yml`, `DEPLOY_PUBKEY=ssh-rsa AAAA…Q= deploy@host` in `.env`. (`sshHost: "example.com"` isn't a test of P2: the low-risk filter already skips "example".)
- Existing test that changes: `findings.ids.test.ts:23` uses `const deploy_ssh = "abcd1234efgh5678";` as its SSH finding. List it for kimchi, who switches it to `ssh_private_key`.
- Flagged (critical): `ssh_private_key = "…"`, `sshKey: "…"`, `sshPrivateKey = "…"`, `SSH_PASSPHRASE=hunter2xyz` in `.env`, any `-----BEGIN OPENSSH PRIVATE KEY-----` line.
- `npm run check`, `npx tsc --noEmit` and tests pass.
**Accepted risk (user):** an SSH secret under a name with none of the specific keywords (e.g. `sshSecret`) may be missed; rare, judged very low risk. Note it in KNOWN-LIMITATIONS.
**Tester follow-up:** kimchi adds the acceptance cases.

## P3. App subtitle still says "AI-powered analysis" (frontend, XS) — approved
Found in the Pages site PR #36. Two places: the landing subtitle in `app/page.tsx` and the page `description` metadata in `app/layout.tsx`. The landing subtitle reads "…surface relevant tests with AI-powered analysis". The app doesn't use AI and doesn't suggest tests (Key Decision 15). Suggested: "Automate PR review investigation. Understand what changed, where it spreads, and which changes deserve a closer look." Wording approved by the user. Change both places to exactly that sentence. Branch `polish-p3` from `origin/sprint-5`; title `[takoyaki] P3: subtitle no longer claims AI or test suggestions`.

## P4. Retake the README and site screenshots (frontend, XS)
After P1 and P3 merge. The current screenshots show the old "AI-powered" subtitle and PR #26's false R007 "password" finding, which P1 fixes. Replace them in the README and the Pages site.

## P5. Scan only the first 300 characters of each line for secrets (backend, S) — merged (#45)
**Order:** after PR #34 merges (same files). Separate PR from P2; whichever merges second rebases.
**Why:** found by banh-mi while reviewing #34, and it predates that PR. The generic `*_secret` name rules in `SECRET_NAME_RULES` (`lib/diff/constants/secret.ts`) backtrack quadratically on long dotted lines: about 0.9 s per 8 KB line. A PR with many such lines could stall the analysis request.
**Decision (user):** don't change the regex engine. RE2 was considered and rejected as too much complexity for this project. The secret scan (R007) checks only the first 300 characters of each added line, and the limit applies to every secret check, known-token formats (`ghp_`, `AKIA`, private key header) included: "let's not bother with unreadable long lines". Past 300 characters a line is beyond human readability on screen, which is a problem of its own. A secret near the start of a long line is still caught, e.g. a Google Cloud service-account key (`"private_key": "-----BEGIN PRIVATE KEY-----\nMIIE…`, about 1,700 characters on one line).
**Scope change (user, via boba, 2026-12-01):**
- **Dropped: reporting cut lines.** No `secretScanCutLines` field, no schema change, no UI note; takoyaki's P5 frontend task is cancelled. Minified and obfuscated code is out of scope. Long lines are cut, not skipped, and most of them are long strings, SVG or data URIs, so a note would be mostly noise. The limit is documented in KNOWN-LIMITATIONS instead.
- **Simplified: a quoted value ends at its closing quote or at the end of the (cut) line.** No special marker for cut lines. The 4-character minimum stays (user confirmed), so `{ email: "", password: "" }` isn't flagged. Intended behaviour change, accepted by the user ("human review finds it easily"): an unclosed quote on a normal line, such as `const password = "abcdefg` (the first line of a multi-line template literal), is now flagged.
**Scope**
- Backend (boba): in `lib/diff/secret.ts`, run all secret checks on only the first **300 characters** of each added line. `api_key = "<400-character value>"` is still flagged (the cut value counts as a literal). Other rules are unchanged.
- **JWT value rule (user approved, proposed by boba):** `token` isn't an R007 keyword, so `token = "eyJ…"`, `AUTH_TOKEN=eyJ…` (.env) and `access_token: "eyJ…"` aren't flagged today at any length. A `token` name keyword would over-match (`csrfToken`, `tokenizer`, `nextPageToken`, `tokenCount`), so add a value rule to `SECRET_VALUE_RULES` instead: `valueRule("JWT", /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}/)` (a JWT's header and payload both start with `eyJ`, base64 for `{"`). It applies to every file kind and variable name.
  - **Stays as is (user, via banh-mi, 2026-12-02, #53 review):** keep `{10,}`. Don't chase JWT variations: no tests pinning the minimum length or the `\b`, and no handling of variants.
- **Shell fix from the #34 re-review:** apply `NOT_UNION` to code files only, so `export DB_PASSWORD="hunter2xyz" | tee log` is flagged again.
**Acceptance**
- An 8 KB and a 100 KB single added line of `a.a.a.…`, and of `password.password.…`, are scanned quickly (under 50 ms in total; boba measured 2.0 ms worst case per 100 KB line).
- Still flagged on a line over 300 characters: a private key header in the first 300 characters (service-account JSON), a keyword assigned a long quoted value (`api_key = "<400-character value>"`), and a JWT near the start of the line under any name (`token = "eyJ…"`, `AUTH_TOKEN=eyJ…`). Not flagged: a secret that starts after character 300.
- Now flagged: `const password = "abcdefg` (unclosed quote). Still not flagged: `{ email: "", password: "" }`.
- A secret on a normal-length line is still flagged; all existing R007 tests pass unchanged.
- `npm run check`, `npx tsc --noEmit` and tests pass.
**JWT decisions (user, via banh-mi, 2026-12-02):**
- A JWT stays critical under R007. The app never decodes JWTs: judging a JWT's role or expiry isn't this app's job, and a JWT that can't be inspected may be a long-lived Supabase `service_role` key.
- boba rewords the JWT finding's message only, e.g. "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine."
- The Supabase anon-key false alarm is on the back burner; the user leans towards a KNOWN-LIMITATIONS entry rather than a fix.
**Docs (mochi, when merged):** add to `docs/KNOWN-LIMITATIONS.md` (R007): "a JWT is always flagged; the app doesn't check whether it's a public key, such as a Supabase anon key", and "only the first 300 characters of each added line are checked for secrets; a secret that starts after character 300 isn't detected" (e.g. in a minified file).
**Tests merged: #53.** **Tester follow-up:** kimchi adds the long-line regression test, the acceptance cases and one case for the unclosed quote. The timing test asserts a loose bound (under 1 s for the 8 KB and 100 KB lines together) so it isn't flaky on shared CI runners; the 50 ms target is checked by hand and the measured time reported in the PR. A regression still fails clearly: the old behaviour takes about 2 minutes on the 100 KB line. **In review: #53** (measured 43–45 ms for all 12 scans; 14/14 mutations caught).

## P6. Named R007 rules flag a name without checking the value (backend, S) — merged (#55, tests #57)
**Order:** after P5 (same file, `lib/diff/constants/secret.ts`). Found by banh-mi, confirmed on `sprint-5` at `bddf2ae`; older than #34, which doesn't touch it.
**Cause:** the rules built by `nameRule` (`GITHUB_TOKEN`, `AWS_SECRET`, `AWS_ACCESS_KEY`, `ENCRYPTION_KEY`, `OAUTH_TOKEN`, `STRIPE_SECRET`, `SLACK_TOKEN`, `JWT_SECRET`) end at `name =` or `name:` and never check the value. It's the same false alarm P1 fixed for passwords. The worst case is the standard GitHub Actions line `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}`, so almost any PR touching a workflow gets a critical finding.
**Scope:** give `nameRule` the same assigned-literal check as the generic and keyword rules (`ASSIGNMENT` + `literalAfter(fileKind)`, one rule per file kind).
**Acceptance**
- Not flagged: `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` in `.github/workflows/ci.yml`; `const github_token = process.env.GITHUB_TOKEN;` and `const jwt_secret = getSecret();` in `src/a.ts`.
- Flagged (critical): `jwt_secret = "abcd1234"` in code, `AWS_SECRET=abcd1234` in `.env`, `GITHUB_TOKEN: ghs_…` (value rule).
- Not flagged: an empty value, `SLACK_BOT_TOKEN=` (decided, consistent with P1's 4-character minimum).
- Existing R007 tests pass, except these, which pin the old name-only behaviour (found by banh-mi at `1d4a856`). List them in the PR for kimchi:
  - `rules.R007.formats.test.ts`: the `"SLACK_BOT_TOKEN with no value", "SLACK_BOT_TOKEN="` case expects an empty value to be flagged; it should expect no finding.
  - `rules.R007.formats.test.ts` lines 22, 29, 36 expect `const github_token = "abc";` to be flagged. `rules.R007.skips.test.ts` line 12 (`const latestToken = { github_token: 'abc' }`, expects 1 finding) fails for the same reason. Line 74 keeps passing (it expects `[]` on a test path), but with `"abc"` it would no longer test the skip. `"abc"` is under the 4-character minimum; if those tests are about something else, use a 4+ character value.
- Why the tests missed it: no R007 test gave a named rule a non-literal value (`process.env.X`, `${{ secrets.X }}`, a call), so the tests matched the name-only behaviour.
**Decision in #55 (boba):** the keyword rules (password, API key, SSH) now share the named rules' builder (`assignedNameRules`); their regexes are unchanged apart from a `(?:…)` group around the keyword.
**Failing until kimchi's test PR:** 18 tests, all fixtures whose value is under 4 characters or empty (listed in #55). Beyond the R007 files above: the shared UI fixture `app/components/__tests__/fixtures.ts:40` (`github_token = "abc"`, 11 of the 18) and `aggregate.test.ts` lines 56 and 123. Test PR: **#57**; it fails without #55, so the user merges #55 then #57 back to back.
**Change requested (user, via banh-mi, #55 review):** add `(?<!\btype\s+)` to the start of `SECRET_NAME`, so the generic `*_secret` rule skips TypeScript type aliases like the keyword and named rules do. Not flagged: `type aws_secret = "abcdefg"`, `type client_secret = "abcdefg"`. Still flagged: `const client_secret = "abcdefg"`, `CLIENT_SECRET=abcdefg` in `.env`. Keyword rules confirmed behaviour-neutral by banh-mi (before/after `analyzeDiff` on 27,846 lines).
**Tester follow-up:** kimchi updates the tests above and adds the acceptance cases, including the non-literal values. kimchi adds the four type-alias cases above to #57.

## P7. Comment the secret regexes (backend, S) — merged (#75, 2026-12-03)
**#75 (boba):** RX-067 to RX-118, no behaviour change (all 114 built regexes identical in source, flags and order). `constants/secret.ts` split into six files under `constants/secret/` (start with `rules.ts`). Inventory and two P15 notes in the PR body. **Docs (mochi, done 2026-12-03):** REGEX-INVENTORY rows RX-067–118, CODER.md §13. Older briefs above still name `lib/diff/constants/secret.ts`; it's now the folder `lib/diff/constants/secret/`. **Tester follow-up:** kimchi updates six R007 test headers that name the old file.
**Also (user, 2026-12-02):** number each regex with the same `RX-nnn` tags as P14, continuing P14's numbering (from RX-067), and cover `lib/diff/constants/patterns.ts` (`PASSWORD_PATTERNS`, `API_KEY_PATTERNS`, `SSH_PATTERNS`) and `lib/diff/util/strip-comment.ts` as well. Comment format and the "non-trivial" test are in P14.
**Order:** last of the R007 items, after P11, so the comments describe the final patterns. Comments only: no behaviour change. The user finds these regex sections hard to follow.
**Scope:** in `lib/diff/constants/secret.ts`, one short comment per named piece: the fragments `QUOTED_VALUE`, `SHELL_QUOTED_VALUE`, `BARE_VALUE`, `DOTTED_REFERENCE`, `INTERPOLATION`, `CONFIG_VARIABLE`, `SHELL_REFERENCE`, `NON_LITERAL_WORDS`, `ASSIGNMENT`, `TYPE_ANNOTATION`, `NOT_UNION`, and the builders and tables `ASSIGNED_LITERAL`, `literalAfter`, `nameRule`, `valueRule`, `genericRule`, `keywordRules`, `SECRET_VALUE_RULES`, `SECRET_NAME_RULES`, `KEYWORD_RULES`, `LOW_RISK_LINE` (plus anything P5 or P6 adds, such as the JWT rule and the 300-character cut).
- Each comment says what the piece matches, with one line it matches and one it doesn't, taken from the existing R007 tests (name the test file), so the examples are real and checked.
- A short header comment on how the pieces fit together:
  - **Value rules** recognise a secret by its format (`ghp_`, `AKIA`, a private key header, a JWT). They run first and skip the example/mock/test filter.
  - **Name rules** recognise a secret by the name it's assigned to: the named rules, the generic `*_secret` rule and the keyword rules.
  - **`ASSIGNED_LITERAL`** decides what counts as a hard-coded value per file kind: in `code` the value must be quoted; in `config` (`.env`, YAML and similar) and `shell` it may also be unquoted. `$VAR`, `${…}`, `process.env` and calls never count.
- **Split `secret.ts` by topic as part of this task (user decision)**, e.g. value fragments, rule builders, rule tables, each file under Biome's 10 KB limit. Update imports; no re-export shims unless needed.
**Acceptance:** every built regex is byte-identical before and after the split and comments (banh-mi checks); `npm run check`, `npx tsc --noEmit` and tests pass.

## P8. Drop the Go `name type =` form from R007 (backend, XS) — approved
**Decision (user, via kimchi):** R007 targets JS/TS syntax; Go isn't a focus.
**Order:** boba does it after P2 (#41), before P5. P8 changes `lib/diff/constants/secret.ts` and P2 changes `patterns.ts`, so they don't conflict; P5, P6 and P7 rebase on top.
**Scope:** remove the Go `name type =` branch from `TYPE_ANNOTATION` (`|\s+[\w.]+`). Nothing else changes.
**Effect:** fixes the comment false alarm `// the password field = "…"` (and the single-`=` public-key line, which P2 also fixes). Accepted cost: Go `var password string = "…"` is no longer flagged.
**Acceptance:** kimchi ran the backend suite with the branch removed: 0 of 1187 tests fail, so no tests change. `npm run check`, `npx tsc --noEmit` and tests pass.
**Docs (mochi):** drop the comment example from the R007 false alarms in KNOWN-LIMITATIONS; add that Go's `var name type = "…"` isn't flagged.

**Also decided (user, via kimchi), no task:** UI text under a keyword name, the single-literal interface member and lines over 300 characters are accepted as known limitations.

## P9. Match camelCase secret names in R007 (backend, S) — merged (#62, 2026-12-03); tests in review (#67)
**Decision beyond the brief (user approved, via boba, 2026-12-02):** also split camelCase inside a quoted string when it's followed by `:` or `=` (optionally with `]` between), because then it's a key, not a value: `"clientSecret": "…"` (JSON), `'githubToken': '…'` (YAML) and `headers["stripeSecretKey"] = "…"` are flagged. Quoted values are still never split. P9's two new regexes get their RX numbers in P7.
**Status:** in review (#62). **Decision in #62 (boba):** unquoted values in config and shell files are never split either, like quoted ones. Otherwise `DB_PASSWORD=myTestPw9` (.env) became `my_Test_Pw9` and was skipped by the "test" placeholder filter, and `DB_PASSWORD=abC` became a false alarm. P9 adds 6 regexes or pieces for P7 to number (listed in #62). 1472/0 with no test changes; kimchi adds the acceptance and unquoted-value cases after merge. **Review (banh-mi):** code files clean (8,889 real camelCase lines: 3 correct new finds, 0 lost). **User decision (c), 2026-12-03: no camelCase split in YAML files.** Kubernetes and Helm keys such as `secretName: tls-cert` and `existingSecret: my-db-secret` became critical false alarms. This overrides the YAML part of the quoted-key decision above; JS/TS is unchanged. After merge, mochi replaces "Secret names written in camelCase" in KNOWN-LIMITATIONS with one line: camelCase secret names in YAML files aren't matched.
**Decision (user, via kimchi):** fix the "Secret names written in camelCase" limitation.
**Order:** after P6, before P7 (P7 comments the final patterns). Same files as P5, P6 and P8. Boba's queue: P8, P5, P6, P9, P7.
**Approach (probed by kimchi, no regex changes):** before the name rules and `LOW_RISK_LINE` run, split camelCase words with `_`: `line.replace(/([a-z0-9])([A-Z])/g, "$1_$2")`. Value rules (`ghp_`, `AKIA`, private key, JWT) keep running on the raw line. **Don't split inside quoted values:** otherwise `"abC"` becomes `"ab_C"` and passes the 4-character minimum.
**Acceptance** (each `= "abcd1234efgh5678"` in `src/a.ts` unless stated)
- Now flagged: `githubToken`, `clientSecret`, `jwtSecret`, `stripeSecretKey`, `slackBotToken`, `awsSecretAccessKey`
- Now skipped as placeholders: `mockApiKey`, `testPassword`
- Unchanged: `contestApiKey`, `latestPassword` still flagged; `type PasswordMode = "hashed"`, `passwordMode: "plain" | "hashed"`, `passwordHash = await …` still not flagged; `secretary`, `secretsManager` not matched; `SSOConfig` not split
- Accepted new matches (same as snake_case today): `secretName = "db-credentials"`, `isSecret = "true"`
- `const password = "abC";` still not flagged (no split inside the value)
- kimchi applied the split temporarily and 0 of 1187 backend tests failed, so no tests change. `npm run check`, `npx tsc --noEmit` and tests pass.
**Update (boba, 2026-12-03):** #62 now leaves YAML files unsplit (decision (c)); back with banh-mi for re-review. YAML cases for kimchi are in the PR body.
**Decision (user, 2026-12-03):** "spending time on YAML config is not the focus we want." No more YAML work in P9: banh-mi reviews the JS/TS behaviour and doesn't raise YAML edge cases; kimchi's P9 tests cover JS/TS, plus one case pinning that YAML isn't split. YAML gaps aren't listed in KNOWN-LIMITATIONS.
**Tests (kimchi, drafted 2026-12-03):** `lib/__tests__/rules.R007.camel-case.test.ts`, 31 cases, passing against #62 (1d5895b): the JS/TS acceptance list, the approved quoted keys (JSON included), values not split; one `.env` name plus the two unquoted-value cases; one YAML case (not split); a `splitCamelCase` unit test for `SSOConfig`. Six deliberate breaks of #62's code each failed 1–7 tests. PR opens after #62 merges.
**Docs (mochi, done 2026-12-03):** "Secret names written in camelCase" removed from KNOWN-LIMITATIONS, TESTING.md and ROADMAP "Later". The YAML gap isn't listed (user, 2026-12-03).
**Tester follow-up:** kimchi adds the acceptance cases.

## P10. Remaining `ssh_key` false alarms (backend, S) — merged (#70, 2026-12-03); tests merged (#73)
**#70 (boba):** decisions beyond the brief: (1) `ssh_key_passphrase` and `private_key_passphrase` added to `SSH_PATTERNS`, so `SSH_KEY_PASSPHRASE=…` / `PRIVATE_KEY_PASSPHRASE=…` stay flagged under "must end the name"; (2) "must end the name" also applies to `private_key`, so `PRIVATE_KEY_BASE64` and `privateKeyPem` are no longer flagged Vitest 1495/0, no existing test changes. **Decided (user, 2026-12-03):** `private_key` names stay flagged whatever follows (`PRIVATE_KEY_BASE64`, `privateKeyPem` unchanged from sprint-5); only the SSH keywords must end the name. `private_key_passphrase` is dropped as a keyword (covered by `private_key`); `ssh_key_passphrase` stays.
**Docs (mochi, done 2026-12-03):** KNOWN-LIMITATIONS R007: `SSH_KEY_B64`-style names are missed; `privateKeyPath = "…"` is still a false alarm; replace "SSH key paths and tool settings".
**Tests (kimchi, drafted 2026-12-03):** new block in `rules.R007.ssh-keywords.test.ts`, passing against ffc7e1e; 4 deliberate breaks each fail 2–6 tests. PR opens after #70 merges.
**Decision (user, via banh-mi).** **Order:** after P2 (#41) merges, before P7.
**Scope**
- For the SSH keywords only, the keyword must end the name. Today it may be followed by more name characters, so `SSH_KEY_PATH=/home/u/.ssh/id_rsa` (`.env`), `const SSH_KEYGEN_ARGS = "-t ed25519";`, `const sshKeys = "…"` and `sshKeyPath = "~/.ssh/id_rsa"` are flagged. Accepted trade-off: a name like `SSH_KEY_B64` is no longer flagged.
- Skip values that start with a public-key prefix (`ssh-rsa`, `ssh-ed25519`, `ecdsa-sha2-`), so `ssh_key: "ssh-ed25519 AAAA… u@h"` isn't flagged.
- **Remove `"ssh_private_key"` from `SSH_PATTERNS`** (user, via banh-mi, 2026-12-02; found by kimchi). It's redundant: any name containing it also contains `private_key`, which matches the same lines, and the SSH message doesn't name the keyword, so nothing visible changes. No test can tell it's there. All `ssh_private_key` / `SSH_PRIVATE_KEY` cases in `rules.R007.ssh-keywords.test.ts` and `findings.ids.test.ts` must still pass unchanged.
**Acceptance**
- Not flagged: the five lines above.
- Still flagged: `ssh_key = "…"`, `sshKey: "…"`, `SSH_PRIVATE_KEY=…`, `deploy_ssh_key = "…"`, `sshPassphrase = "…"` (each with a 4+ character literal).
- `npm run check`, `npx tsc --noEmit` and tests pass; list any test that pins the old behaviour for kimchi.
**Docs (mochi):** add `SSH_KEY_B64`-style names to KNOWN-LIMITATIONS.

## P11. YAML template placeholders aren't secrets (backend, XS) — dropped (user, 2026-12-03: "nope, ignore yaml and we will not be processing them")
**Decision (user, via banh-mi).** **Order:** before P7.
**Problem:** `password: "{{ .Values.password }}"` in a Helm or Ansible file is critical today, for every keyword rule. `${…}` and `$VAR` are already excluded; `{{ … }}` isn't.
**Fix:** add values that start with `{{`, quoted or not, to the reference exclusion for `config` files, next to `CONFIG_VARIABLE`.
**Acceptance**
- Not flagged: `password: "{{ .Values.password }}"`, `password: {{ vault_db_password }}`.
- Still flagged: `password: "abc{{x}}"` and plain literals.
- `npm run check`, `npx tsc --noEmit` and tests pass.

## P12. R007 skips comments (backend, S) — merged (#71, 2026-12-03); tests merged (#74)
**#71 (boba):** decision beyond the brief: lines starting with `/*` or `*` are skipped only in JS/TS files, because the "code" file kind also covers Markdown, where `* token: ghp_…` is a bullet and must still be flagged. Vitest 1494/0, no test changes. JS/TS limits for KNOWN-LIMITATIONS are in the PR body. Merges cleanly with #70 in either order. P7 starts after #70 and #71 merge (both add regexes).
**Tests (kimchi, drafted 2026-12-03):** new `rules.R007.comments.test.ts` plus 6 file-kind cases in `strip-comment.test.ts`, passing against 7c8f5b9; 5 deliberate breaks each fail 1–8 tests. Pins two JS/TS known limits: `/* x */ password = …` is skipped (the whole line counts as a comment), and `;//` with no space is still flagged. **Review (banh-mi):** one fix requested: skip JSX comment lines `{/* … */}` (`BLOCK_COMMENT_LINE = /^\s*(?:\{?\/\*|\*)/`); kimchi tests them as skipped. **Docs (mochi, done 2026-12-03):** KNOWN-LIMITATIONS got #71's four JS/TS limits, plus: a JS/TS line starting with `*` is skipped even when it's code (generator method `*items() {`, wrapped multiplication), as are lines inside a multi-line template string starting with `*` or `//`; and "code after a block comment on the same line is skipped" extends to JSX `{/* x */} …`.
**Optional P18 tidy-ups (banh-mi, not scheduled):** `setup.sh` resets the restart file's owner and mode on every run, and removes an old `/etc/sudoers.d/pr-intelligence` itself.
**Decisions (user, via kimchi, 2026-12-01):**
- "yeah, if someone decided to put a real password in the comments, unfortunately, it won't be flagged. a human review would easily catch them"
- Value rules too: "no there is no need to flag ghp_ and AKIA.. inside comment". A comment is skipped entirely by R007.
- Block comments: "yes, lines starting with /* * are definitely code files"
**Order:** after P11, before P7. It's its own task, not part of P7: P7 is comments-only, and its acceptance (built regexes byte-identical) has to stay a pure no-behaviour-change check. **Prerequisite:** kimchi's small test PR moving two `# demo` cases (below) merges first.
**Today** (`lib/diff/secret.ts` `findMatch`): the trailing comment is stripped, but the stripped code is used only for the `LOW_RISK_LINE` filter. Value rules and `findNameMatch` test the raw line, and a fully commented line falls back to the raw line, so `// password = "hunter2xyz"` is flagged.
**Scope**
- Value rules, `LOW_RISK_LINE` and name rules all run on the code with the trailing comment stripped. If nothing is left, the line is all comment: R007 skips it.
- **Comment markers by file kind** (`stripTrailingComment` treats `//` and `#` as comments everywhere today):
  - `code`: `//` only. `#` isn't a JS/TS comment: a private field `  #password = "hunter2xyz";` must stay flagged.
  - `config` and `shell`: `#` only.
  - Add the file kind as an **optional** parameter of `stripTrailingComment`; with no kind it keeps today's behaviour (`//` and `#`), so `lib/__tests__/strip-comment.test.ts` doesn't change.
- **Block comments in code files:** a line whose trimmed text starts with `/*` or `*` is all comment (JSDoc ` * password: hunter2xyz`, `/* password = "hunter2xyz" */`). Not tracked, and listed as known limitations: a comment in the middle of code (`/* x */ password = "…"`), and lines inside a multi-line `/* … */` block that don't start with `*`.
**Acceptance** (`src/a.ts` unless stated)
- Not flagged: `// password = "hunter2xyz"`, `const a = 1; // password = "hunter2xyz"`, `// const t = "<ghp_ token>";`, ` * password: hunter2xyz`, `/* password = "hunter2xyz" */`; in `.env`: `# PASSWORD=hunter2xyz`, `# AWS_KEY=<AKIA key>`.
- Still flagged: `  #password = "hunter2xyz";` (private class field), `const password = "hunter2xyz"; // TODO`, a token in the code part followed by a `// test` comment (`formats.test.ts:93`), `PASSWORD=hunter2xyz # old` in `.env`.
- kimchi tried this on c37f55e: 2 of 1195 backend tests fail, both `# demo` comments in `src/a.ts`, where `#` isn't a JS comment (`rules.R007.skips.test.ts:37` and `:57`). kimchi moves them to a config file (e.g. `config/app.ini`) in a small test PR before boba starts. After that, no test should change; list any that does.
- `npm run check`, `npx tsc --noEmit` and tests pass.
**Docs (mochi):** add to KNOWN-LIMITATIONS: secrets and tokens inside comments aren't flagged (by design), plus the block-comment limits above.
**Tester follow-up:** kimchi adds the acceptance cases.

**Boba's queue:** P8, P5, P6, P14, P9, P17 (CI), P18 (deploy, with hardening), P19 (remove R006/R011), P20 (update PRs), P10, P11, P12, then P7 last.

## P14. Comment and number every non-trivial regex outside the secret scan (backend, S) — merged (#58); inventory in `planning/REGEX-INVENTORY.md`
**#58 (boba):** comments only, 11 files under `lib/` plus `app/components/ChangedFilesTable.tsx` (RX-066, the path split #54 added); RX-001 to RX-066; `.source` and `.flags` of all 50 exported regexes identical before and after; 1402 tests pass with no test changes, so no tester follow-up. P7 continues from RX-067 (see below). Decisions beyond the brief: 8 plain word, literal-path or extension regexes stay uncommented (listed in the PR); the `keywordSegment()`/`directory()` helpers are numbered as templates (RX-042/043) and each call site gets its own number for the built regex (RX-044, 053, 054, 057, 061). The PR's inventory is now `planning/REGEX-INVENTORY.md`.
**Review (banh-mi):** the code is identical with comments stripped; all 65 comments accurate. Two fixes before merge (user OK): RX-030's comment wrongly claims `~=` is tested; and #54 adds an in-scope regex, `split(/(?<=\/)/)` in `app/components/ChangedFilesTable.tsx`, which boba numbers **RX-066** after #54 merges. Merge #58 after #54.
**Going forward:** a regex added after P14 gets its `RX-nnn` comment in its own PR (CODER.md "Regex comments").
**Decision (user, 2026-12-02):** a developer new to the codebase spends too long working out what the regexes do. boba comments every regex that is more than a simple word match and numbers them, so the user can do a deep dive later (P15) and refactor them to be readable. The numbers are temporary: they exist to refer to each regex during that review.
**Order:** after P6. It touches different files from the R007 work, so it won't conflict. P7 does the same for the secret scan and continues the numbering.
**Scope:** every regex in `lib/` and `app/` (not tests) **except** the secret-scan files P7 covers (`lib/diff/constants/secret.ts` or its split files, `lib/diff/constants/patterns.ts`, `lib/diff/secret.ts`, `lib/diff/util/strip-comment.ts`). That includes path rules (`lib/diff/constants/paths.ts`), code-pattern rules (`lib/diff/change-detection.ts`, `lib/diff/code.ts`), dependency manifests, blast radius, mode change, the patch parser and `lib/constants.ts`.
- **Non-trivial** means anything beyond a plain word or extension match: alternation, groups, lookarounds, character classes, quantifiers on more than one character, anchors that change meaning (`(^|/)`), or a regex built from pieces (`new RegExp`, template strings). `/\.md$/i` or `/^README/` don't need a comment; when in doubt, comment it.
- **Format**, directly above the regex (or above each piece of a built one):
  ```ts
  // RX-012: <what it matches, in plain words>.
  //   Matches: `<example>`  Doesn't match: `<example>`  (<test file that has these cases>)
  ```
  Examples come from the existing tests where one exists; otherwise write a plausible one and say "(no test)". A regex that exists for a known limitation says so (`see KNOWN-LIMITATIONS: …`).
- **Numbering:** `RX-001` upwards, in file order (sorted by path), then line order. Number a regex built from pieces once per piece and once for the built result.
- **Inventory for mochi:** list each number in the PR body as `RX-nnn  file:line  one-line summary`. mochi turns it into `planning/REGEX-INVENTORY.md` for P15.
- Comments only: no regex, name or behaviour changes. Don't rename or restructure, even where it's tempting; note it in the PR for P15 instead.
**Acceptance:** every non-trivial regex in scope has a number and a comment with a matching and a non-matching example; every built regex is byte-identical before and after (banh-mi checks, e.g. by printing each exported regex's `.source` and `.flags` before and after); `npm run check`, `npx tsc --noEmit` and tests pass, and no test changes. Files stay under Biome's 10 KB limit; if comments push one over, split it by topic and say so in the PR.

## P15. Regex deep dive and readability refactor (user) — owner: the user; moved to the iteration after Sprint 6 (2026-12-04)
**Branch:** off `staging` or `sprint-6`; the PR targets `sprint-6`.
**Decision (user, 2026-12-02):** the user reviews every numbered regex (`planning/REGEX-INVENTORY.md`) and refactors them to be human-readable and understandable.
**Depends on:** P14 and P7 merged (all regexes numbered and commented). Both merged; ready for the user.
**Notes collected for the deep dive:**
- From P14 (#58): `paths.ts` and `constants/secret/file-kinds.ts` (was `constants/secret.ts`) both export a `CONFIG_FILE_PATTERNS`, with different contents.
- From P7 (#75): RX-087's `env\(` only works when a letter or digit follows, because of the `\b` after the group; `env("X")` gets past it but isn't flagged anyway. RX-087 has no effect in code, where a value must start with a quote.
- RX-118's code comment says "one space or tab", but `/\s/` is any whitespace; the inventory already says "one whitespace character (in practice a space or tab)". Left as is per the user (2026-12-03); fix the wording if the refactor touches it.
- **Trivial threshold (user, 2026-12-03):** regexes under 10 characters need no comment or number (CODER.md §13); use the same line when deciding what the refactor leaves alone.
- Three overlapping test-path checks with slightly different rules: `TEST_PATHS` (RX-057/058, lowercased path, counts `fixture`/`fixtures` folders), `TEST_FILE_PATTERNS` (RX-059/060, `i` flag) and `FIXTURE_PATTERN` (RX-028).
- RX-046 matches `dockerfile.md` (its optional suffix accepts `.md`); RX-052 repeats the same Dockerfile pattern in a second list.
- RX-025 builds a new `RegExp` for every added line and pattern; it could be compiled once per pattern.
- `[\w]+` in RX-058 is just `\w+`.
- (`ssh_private_key` in `SSH_PATTERNS` was redundant; removed in P10 instead.)

**Started (user, 2026-12-08):** #134 set the standard, `verboseRegex` (`lib/diff/regex/verbose.ts`; CODER.md §13), and converted RX-001 to RX-005. The rest are converted a few at a time in small tasks the user assigns to boba, reviewed by hand by the user alongside other work. Conversions keep behaviour; #134 itself changed four things: RX-001 became case-insensitive and its `github.com` dot is unescaped, RX-003 now accepts a backtick quote (it uses the shared `quote`; it was `["']?`), and `FIXTURE_PATTERN` (RX-028) now also matches a `fixture/` folder. **#136 (boba, user-approved, in review)** restores `PR_URL_REGEX` to its exact pre-#134 source and flags (escaped dot, no `i`), and converts the whole R015 chain, RX-006 to RX-018, into `lib/diff/regex/navigation.ts` (widened by the user, 62a742c); single-use pieces are inlined, and only `NOT_A_PROPERTY`, `LOCATION_OBJECT` and `UNSAFE_VALUE` stay named. On merge, mochi points those inventory rows at `navigation.ts` (verboseRegex) and notes which numbers now share one regex. **Tester follow-up after #136 merges (kimchi):** `PR_URL_REGEX` refuses `HTTPS://GITHUB.COM/…` and `https://githubXcom/…`; fix the stale RX-001 to RX-005 file names in test headers. **`verbose.ts` tests are on hold (user, 2026-12-08):** it may still change while the remaining regexes are converted; its tests come once it's close to final. Cases kept for then: throws: `${/abc/i}` (flags), `${/x y/}` (space), `a ${/#x/} b` (leading `#`), a string piece with a tab. Passes: `/[?\#]/`, `/\#x/`, `/a\.b/` followed by a `#` comment. **Next batch, RX-011 to RX-015 (banh-mi on #136; user to decide):** `QUOTE` (RX-010) and RX-011 to RX-014 are each used only in `SAFE_NAVIGATION_TARGET`, so under the inline rule they may fold into it; that also puts `QUOTE` (capture group 1) in the same regex as the `\1` backreference that depends on it. The "(no test)" non-match cases of RX-003 to RX-005 are still untested.

**Scope and approach:** decided by the user. Behaviour changes found along the way go through the normal flow (mochi briefs, boba builds, kimchi tests). **Numbers (user, 2026-12-08, reversing that morning's rule):** converted regexes keep their `RX-nnn` number. The user removes each number while reviewing that regex by hand, to mark it reviewed; mochi then removes its inventory row.

**Scope policy (user, via banh-mi, 2026-11-27):** the product is "focused on JS/TS, with a basic layer of checks for DevOps and config anti-patterns". Non-JS checks cover the common forms only; their edge cases aren't fixed by default, and a cheap fix for a frequent false alarm can still be approved case by case (as P11 was). **Update (user, 2026-12-03):** non-JS edge cases aren't listed in KNOWN-LIMITATIONS either; the JS/TS focus covers them. Recorded in AGENTS.md (Language Scope, Key Decision 6) and README.

## P13. Mobile changed-files row and faint text contrast (frontend, S) — merged (#52, #54, #56)
**Change (user, via banh-mi, 2026-12-02): no redundant ARIA roles.** #49 restyled the table on phones (`display: grid` on rows) and added explicit `role` attributes plus a `noRedundantRoles` ignore to restore the table semantics that drops. The user rejected that (W3C's first rule of ARIA). Instead:
- **Split #49:**
  - **P13a, faint text:** the `--color-faint` / `text-faint` changes across 12 components and the URL placeholder, as reviewed. No table or layout changes; the disabled Analyze button keeps zinc-500. **Merged: #52** (2026-12-02; #49 closed in its favour).
  - **P13b, phone list:** **merged: #54, with tests #56** (2026-12-02). The `--n`/`clamp()` path CSS relies on a monospace font (the app's `font-mono`).
    - **Decisions in #54 (takoyaki):** the D1c path CSS sits in `app/globals.css`, scoped as `td.file .dir` / `td.file .name`, values copied exactly; the table's 36rem minimum width is dropped (fits from 641 px with no scroll); list paths have no `title`, since the full path is visible, so each path has one `title` in the DOM.
    - **Not a concern (user, via banh-mi, #54 review):** emoji and other deliberately odd file names in path handling.
    - Until kimchi's test PR (**#56**) merges, 2 of 185 app tests fail (the "Not scanned" tooltip tests find the text twice). #56 fails without #54, so the user merges #54 then #56 back to back.
- **P13b scope:**
  - Above 640 px, the plain desktop table: `<table>`, `<thead>`, `<tr>`, `<th scope="col">`, `<td>`. No `role` attributes, no `sr-only` header, no `biome-ignore`, and `display` is never changed on table elements.
  - At 640 px and below, a separate native list (e.g. `<ul aria-label="Changed files">`, one `<li>` per file) with text labels for status, type, lines and severity (visually hidden spans via a CSS class, or a `<dl>`), following D1c's markup.
  - Each layout is hidden with `display: none` in the other's range, so only one is in the accessibility tree.
  - Long paths stay on one line in the desktop table (the `<wbr>` regression banh-mi and takoyaki found in #49), with the full path in `title`.
  - **Cut the folder, never the file name** (user, via banh-mi, 2026-12-02): `src/conf…/keys.ts`, not `src/config/keys.…`. At 1024–1200 px the file column is about 150 px wide and most paths showed only their folder; `title` doesn't help on touch or keyboard. A file name wider than the column wraps onto 2–3 lines rather than being cut.
    - Copy the `td.file`, `.dir` and `.name` rules from `design/analysis.css` and the cell markup from `design/analysis-files.html` (D1c, #51).
    - Set `--n` on each cell to the length of "/name" in characters. Root files (`package.json`) have only a `.name` span: no "/", no `--n`.
    - **Not a flex row:** it puts a line break into copied paths. No `direction: rtl`, no ARIA. Keep the full path in `title`.
    - **Good enough as designed** (user, via galbi, 2026-12-02): a partly shown path for a long file name is fine. Copy the prototype's CSS as it is (#51 at 8e56509); don't refine the truncation further.
- **From D1c (#51; build from `design/analysis-files.html`, markup in `design/components.html` "Changed file row (phone list)"):**
  - `<ul>` with visually hidden "Status:", "Type:", "Lines:", "Severity:" spans (an `sr-only` class).
  - Set `list-style-type: ""` on the list: Tailwind's reset sets `none`, and Safari then drops list semantics.
  - The table starts at 641 px, so use `min-[641px]:` (Tailwind's `sm:` starts at 640 px).
  - `<wbr>` after each `/` in list paths only.
  - Drop the table's minimum width if the app has one: it cut off the severity badge just above 640 px.
  - Check whether the risk indicator count pills stretch when a rule name wraps on phones (fixed in the prototype).
- **Tests:** jsdom ignores CSS, so both layouts are in the DOM and queries in `ChangedFilesTable.test.tsx` will find each path twice. takoyaki lists the tests that break in the PR. kimchi prepares the fix from takoyaki's branch (read only), scoping queries to the table or the list and adding list tests (each `<li>` shows path, status, type, lines and severity with labels), and opens a test PR the user merges right after P13b.
**Decision (user, via banh-mi, 2026-12-02):** on a phone, the changed-files table has to scroll sideways before severity is visible.
**Order:** after galbi's D1b (`planning/DESIGN-TASKS.md`) merges; build from `design/analysis.html` as it is then.
**Scope**
- Below 640 px, render each changed file as the D1b mobile row, with the severity badge visible without horizontal scrolling. The desktop table doesn't change.
- Faint text (`text-zinc-500` and similar, today `#71717a`) uses the new STYLEGUIDE.md "Text" faint value wherever it sits on the card or page background.
- **Keep table semantics on mobile** (banh-mi, #47 review): the prototype hides `thead` and sets `display: grid` on `tr`, which drops table roles in some browsers. Keep the roles (e.g. explicit `role` attributes, or a list with labelled items) and give type, lines and severity visually hidden labels so screen readers still announce them.
- Optional: let long paths break after a `/` rather than mid-word.
- Not part of this task: the rest of the palette (U7) and the logo (U8).
**Acceptance:** at 375 px the analysis page has no horizontal scroll and every changed file shows its severity; desktop unchanged; `npm run check`, `npx tsc --noEmit` and tests pass.
**Tester follow-up:** kimchi checks the mobile row renders severity for each file.

## P16. App icons as separate SVG files (frontend, XS) — merged (#59, tests #60)
**#59 (takoyaki):** a shared `MaskIcon` sets `display: inline-block` inline, because `PRForm` passes the class `inline`, which would otherwise give the span no size and hide the spinner. Chrome: old and new identical side by side (color, size, 25/75% opacity; spinner rotates at 16×16 px in the button's color). The BlastRadius warning wasn't seen live (PR #1 doesn't trigger it). 2 of 185 app tests fail (`BlastRadius.test-signal.test.tsx` queries `svg`); kimchi's test PR **#60** merges right after #59 (adds the first spinner test and a check that no app component has inline `<svg>`). STYLEGUIDE's `<Image />` line now names the mask exception.
**Review (banh-mi):** one fix: `verticalAlign: "middle"` in `MaskIcon`'s inline style (a span sits on the baseline, about 4 px above the old SVG's position next to "Analyzing…"); kimchi adds an assertion for it to #60. The BlastRadius warning, triggered live, matches the old one.
**Decision (user, via galbi, 2026-12-02):** graphic assets are stored as separate files, in the app as well as in `design/` (STYLEGUIDE.md "Public Assets"). Today two components draw inline SVG: `app/components/icons/WarningIcon.tsx` (used in `BlastRadius.tsx`) and `SpinnerIcon.tsx` (used in `PRForm.tsx` with `animate-spin`). `public/` has only `.gitkeep`.
**Scope:**
- Move each drawing to `public/images/icons/warning.svg` and `spinner.svg`.
- Both use `currentColor` today. Keep that look with a CSS mask: the components render an element with `mask-image: url(/images/icons/….svg)` (plus `mask-repeat: no-repeat`, `mask-size: contain`) and `bg-current`, so the color still comes from the parent. Don't hard-code token colors into the files. (galbi's suggestion, not yet built or tested.)
- `SpinnerIcon`'s two shapes use 25% and 75% opacity; check in the browser that the mask keeps them, and that `animate-spin` still works.
- Keep the components' names, props and sizes, so `BlastRadius` and `PRForm` don't change. Both stay decorative (`aria-hidden="true"`).
- Any new icon (e.g. a lock icon in Sprint 7) follows the same rule.
**Acceptance:** no inline `<svg>` left under `app/`; both icons look the same as before (color, size, spinner animation); `npx tsc --noEmit`, `npm run check` and tests pass. takoyaki lists any test that breaks; kimchi updates it.
**Order:** after P13b (same frontend owner); independent of backend work.

## P17. CI workflow (backend, S) — merged (#61, 2026-12-03); moved from Sprint 7 (S7-T0), 2026-12-02
**#61 (boba):** Node pinned in a new `.nvmrc` (26.13.1, reused by P18); actions pinned to commit SHAs; read-only token; a new push cancels the PR's older run. The five steps pass in a fresh clone (1413/0). The first Actions run passed in about 50 s (run 46930777162, #61 merged with sprint-5 at 66438f7). Our analyzer flags it with R006 (medium) on `ci.yml`, as expected. After merge, mochi updates README and AGENTS.md Tech Stack.
**Why now (user, 2026-12-02):** the app is deployed to our own server at the end of Sprint 5 (P18), and the deploy runs from GitHub Actions, so CI comes first.
**Brief:** as written in `planning/SPRINT7-TASKS.md` S7-T0 (`.github/workflows/ci.yml` on PRs into `sprint-*`, `staging` and `main`: `npm ci`, `npx next typegen`, `npm run check`, `npx tsc --noEmit`, `npx vitest run`; Node pinned; no secrets). Also make the checks callable from P18's deploy workflow (`on: workflow_call`), so a deploy never skips them.
**Order:** boba's next task after opening P9's PR.

## P18. Deploy to our own server (backend, M) — merged (#68, 2026-12-03); tests merged (#72); runbook in `docs/DEPLOY.md`
**Review (banh-mi, 1f8f58b):** safe. Requested: check the rollback SHA against `^[0-9a-f]{40}$` in `rollback.yml` before `ssh`. Worth a look: a failed health check during a rollback deletes a kept good release. **Decided (user, 2026-12-03):** rollback stays by release tag, with the SHA check added; a failed rollback must not delete the release it rolled back to (requested fix for boba). **Added (user, 2026-12-03):** `GET /health` (Next.js route until Hono) returning the live commit; deploy, rollback and the live site check confirm the expected commit answers. **Tester follow-up:** after #68 merges, kimchi opens one PR with `app/__tests__/health.test.ts` (4 tests, drafted and passing against 494ebfd; mutation-checked) and a 2–3 case test for `lib/image-loader.ts` (`s=<width>` added, existing query kept, never `/_next/image`). **Decided (user, 2026-12-03):** "I'm the only one that can do deploy on main. Okay with clicking." The `production` environment gets the user as required reviewer; `main` gets a ruleset (DEPLOY.md steps 5–6). Undecided: SSH password login off in `setup.sh`, outside uptime monitor.
**Decision (user, 2026-12-02):** the app moves from Vercel to our own VPS: RackNerd KVM, Ubuntu 24.04, **1 GB RAM, 1 CPU core** (chosen to save cost). First deploy when every P task (except P15, the user's regex deep dive) and every D task is merged; a second deploy follows P15.
**Domain (user, bought 2026-12-02):** `prrev.you` ("PR review"). HTTPS from the first deploy. DNS A record, auto-renew and WHOIS privacy set by the user (2026-12-02).
**Constraints**
- **Don't build on the server.** `next build` can run out of memory in 1 GB. GitHub Actions builds; the server only runs the result.
- **The repo is public.** The server IP, SSH keys and `GITHUB_TOKEN` never go in the repo, PR text or logs: the IP and deploy key are GitHub Actions secrets (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`), the app's env lives only on the server. The user sets all of them; agents never get server access or the secrets.
- **Agents never deploy.** A deploy runs only when the user merges into `main` (or starts the workflow by hand).
**Scope (boba)**
1. `next.config.ts`: `output: "standalone"`. Check `node_modules/next/dist/docs/` for this Next version's standalone output and what must be copied next to it (`.next/static`, `public/`).
   - **No image processing on the server (user, 2026-12-03):** boba measured `/_next/image` at 323 MB peak for 8 sizes of one photo (vs 151 MB for a 731-file PR analysis), and any visitor could point it at any image on `*.githubusercontent.com`. Use `images.loader: "custom"` with a small loader that adds GitHub's size parameter (`s=48`) to the avatar URL, so the browser loads a small avatar straight from GitHub. `/_next/image` must return 404. `PRSummary.tsx` doesn't change.
2. `.github/workflows/deploy.yml`, on push to `main` and `workflow_dispatch`:
   - run P17's checks first (`workflow_call`); stop if they fail;
   - `npm ci && npm run build` on the runner, then package the standalone server, `.next/static` and `public/`;
   - copy it over SSH to `/opt/pr-intelligence/releases/<commit sha>`, point the `current` symlink at it, restart the service;
   - health check `http://127.0.0.1:3000/` on the server (via SSH); on failure, point `current` back to the previous release and restart, and fail the workflow;
   - keep the last 3 releases for rollback.
3. `deploy/` folder (committed, no secrets):
   - `setup.sh`: one-time server setup the user runs as root, safe to run twice. Creates an unprivileged `app` user to run the app and a `deploy` user for SSH (key only; no sudo; a systemd path unit restarts the app when `deploy` writes `/opt/pr-intelligence/restart`. **Decided (user, 2026-12-03):** neither `app` nor `deploy` can run sudo; `setup.sh` removes both from the sudo and admin groups and stops if either still can; 83a0ecd); installs the pinned Node version and Caddy; adds a 2 GB swap file; firewall (`ufw`) allows 22, 80 and 443 only; creates `/etc/pr-intelligence.env` (mode 600) with an empty `GITHUB_TOKEN=` for the user to fill in.
   - `pr-intelligence.service` (systemd): runs `node server.js` from `/opt/pr-intelligence/current` as `app` (renamed from `pri`, user 2026-12-03), `HOSTNAME=127.0.0.1`, `PORT=3000`, `NODE_ENV=production`, a Node heap cap that fits 1 GB (e.g. `--max-old-space-size=384`; boba measures), `EnvironmentFile=/etc/pr-intelligence.env`, restart on failure.
   - `Caddyfile`: `prrev.you` reverse proxy to `127.0.0.1:3000`, with Caddy's automatic HTTPS (Let's Encrypt) and HTTP redirected to HTTPS; `www.prrev.you`, if added, permanently redirects to `https://prrev.you`. **No access log** (so a request can never write an API key or token to disk; Sprint 7 sends the user's key in a POST body).
4. **Status:** built on `polish-p18` (avatar loader in: `/_next/image` returns 404, avatar loads from GitHub with `s=48`); the PR opens once #61 merges.
4b. **Hardening: turn off what we don't use (user, 2026-12-03).** The user is wary of Next.js's CVE count but doesn't want a rewrite. Add to this PR:
   - **Caddy allows only `GET` and `HEAD`** (respond 405 to anything else) before proxying. The app has no Server Actions and no POST routes; this keeps POST-based Next attacks (Server Actions, RSC request parsing) from reaching Node. Sprint 7's AI route will need one named exception; note that in a Caddyfile comment.
   - **Request body limit in Caddy** (`request_body` `max_size`, e.g. 16KB).
   - **Caddy returns 404 for `/_next/image*`**, so turning the image optimizer back on by mistake still exposes nothing.
   - **`poweredByHeader: false`** in `next.config.ts`.
   - **sharp not shipped:** exclude `node_modules/sharp/**` and `node_modules/@img/**` from the standalone output (`outputFileTracingExcludes`; check this Next version's `output.md`). Confirm in the built `.next/standalone` that they're gone and the avatar still loads. Don't use `npm ci --omit=optional`: it also drops native build packages Next needs.
   - Keep the app free of middleware (`proxy.ts` in this Next version): none exists, which keeps CVE-2025-29927-style middleware bypasses off the table.
   - **Done (boba, ef7671a on polish-p18, 2026-12-03):** checked on a Linux build behind the real Caddyfile: POST, PUT, PATCH, DELETE, OPTIONS and TRACE get 405; a 20 KB body gets 413; no `x-powered-by`; `/_next/image` 404; no sharp or @img in the release; the avatar loads. `outputFileTracingExcludes` needs the key `"**"` (the docs' `"/*"` left sharp in). For the runbook: a deploy doesn't update Caddy; after a Caddyfile change the user reruns `setup.sh`.
   - **Acceptance:** `curl -X POST https://prrev.you/` and `curl -X POST https://prrev.you/api/pr` get 405 from Caddy; `curl -I` shows no `x-powered-by`; `/_next/image?url=…` gets 404; no `sharp` or `@img` folder in the release.
5. Send mochi the runbook text (server setup, the secrets to add, first deploy, rollback, reading logs with `journalctl`), for `docs/DEPLOY.md`.
**From banh-mi's #61 review:** the deploy workflow's concurrency group must differ from CI's (`ci-<workflow>-<ref>`), or they block each other; if several merges land while a deploy's checks run, GitHub cancels the middle run (say so in the runbook); the required status check for branch protection is `checks`.
**Acceptance**
- `https://prrev.you` serves the app with a valid certificate; `http://` redirects to it.
- Merging into `main` deploys without manual steps; a failing check or health check leaves the previous release running.
- On the server, idle memory of the app plus Caddy stays well under 1 GB (boba reports the number from the user's first deploy); analyzing a large PR (e.g. 300+ files) doesn't crash the service.
- No secret, IP or token appears in the repo, the workflow logs or the PR.
- `npm run check`, `npx tsc --noEmit` and tests pass; `npm run dev` still works locally.
**Tester follow-up:** none in Vitest; the user's first deploy is the check, with banh-mi reviewing the workflow and scripts.
**HTTPS is required before Sprint 7 ships** (users send their Anthropic API key to the app). With the domains above it's in place from the first deploy.
**Order:** after P17. The deploy itself waits for P6, P7, P9–P12 and P16 to merge.

## P20. Automatic update PRs for Next.js and React (backend, XS) — version updates merged (#69); Dependabot deferred
**Status (boba, 2026-12-03):** #69 updates to Next 16.5.0 and React 19.3.1. Next 16.5.0 bundles React `19.3.0-canary-89d7b2b4-20261123`, which contains the GHSA-xqc2-xf4c-x3h3 fix. Checks, build and `npm audit` pass (Vitest 1463/0); P18's release still has no image packages. **Dependabot deferred** (user, via boba): `.github/dependabot.yml` isn't in #69. Notes for when it's picked up: without `target-branch`, an `allow` list also limits security updates; with `target-branch: staging` the config covers version updates only and security PRs still go to `main`; the config takes effect only once it's on `main`.
**Why (user, 2026-12-03):** the worst Next.js CVEs hit the App Router core, which can't be switched off, so the main defence is patching fast. With deploy-on-merge (P18), a patched build is live minutes after the user merges.
**Scope:** `.github/dependabot.yml` for npm: weekly version updates grouped into one PR for `next`, `react`, `react-dom` (and `eslint-config-next` / `@next/*` if present); other packages security updates only. Limit open PRs to a few. Label the PRs so they're easy to spot. Say in the PR which branch Dependabot targets (default branch `main`, or `staging`); the user decides. The user turns on Dependabot alerts and security updates in the repo settings (agents can't).
**Also in this PR (user, 2026-12-03): update to `next@16.5.0` and `react` / `react-dom@19.3.1` before the first deploy.** All branches run Next 16.4.6 and React 19.3.0. `npm audit` is clean and every Next advisory is fixed by 16.4.6, but React's critical RSC remote-code-execution advisory (GHSA-xqc2-xf4c-x3h3, 2026-10-14) lists 19.3.0, and the copy of `react-server-dom-*` bundled inside Next 16.4.6 is labelled `19.3.0-canary-…-20261002`, older than the fix. Updating removes the doubt. Keep exact versions (no `^`) as today; read the 16.5.0 release notes for breaking changes and check `node_modules/next/dist/docs/` for anything renamed; `npm run build` and a local run of the analysis page must work. Say in the PR which React version Next 16.5.0 bundles.
**Depends on:** P17 (#61) merged, so update PRs run CI.
**Acceptance:** the config validates (GitHub shows no Dependabot config error on the PR); CI passes on the PR with the new versions; `npm audit` clean; `npm run build` and `npm run check` pass. P18's standalone output still excludes sharp after the update.
**Tester follow-up:** none.

## P19. Remove the CI/CD and infrastructure rules, R006 and R011 (backend, S) — merged (#64, tests #66, 2026-12-03)
**#64 (boba):** on its own, 2 type errors and 66 failing tests, all in test files (listed in the PR), including `FILES.medium` in `app/components/__tests__/fixtures.ts:45`, a workflow file that was medium only because of R006. Merges together with kimchi's test PR **#66** (#64 then #66; with both, 1462/0 and tsc clean). #66 deletes the R006/R011 test files, moves `FILES.medium` to `src/auth/session.ts` (R001), and adds `rules.retired.test.ts` (9 CI/infrastructure files: no finding, a key still R007, a Dockerfile still R009).
**Decision (user, 2026-12-03):** "because we decided to focus on JS/TS we're not going to bother with CI config at all." R006 (CI/CD) and R011 (infrastructure-as-code) are removed and their IDs retired, like R017. Prompted by R006 flagging our own first CI workflow (#61) as medium.
**Stays:** R007 secret detection keeps scanning every text file, including workflows, YAML, shell, Dockerfiles and Terraform (user: a leaked key is just as real there). R009 (production config, including the Dockerfile name in `CONFIG_FILE_PATTERNS`), R018 (script permission) and R005 stay as they are. CI and infrastructure files are still never sent to AI (only JS/TS source is).
**Scope**
- `lib/diff/categorize.ts`: remove `detectCIChanges` and `detectInfraChanges` and their calls.
- `lib/diff/constants/paths.ts`: remove `CI_PATHS` and `INFRA_PATHS` (RX-045, 046, 047, 054, 055, 056; those numbers are retired, not reused). Keep `directory()`/`keywordSegment()` if still used elsewhere.
- `lib/diff/util/risk-scoring.ts`: remove the R006 and R011 entries. `lib/diff/constants/rules.ts`: remove the R006 type. `lib/types/diff/pattern.ts`: remove `CI_CD` and `INFRASTRUCTURE` if nothing else uses them.
- `app/components/_lib/areas.ts`: remove the "CI/CD" and "Infrastructure" Affected Areas.
- `docs/index.html` (Pages site): remove R006 and R011 from its rule list, if listed.
- Anything else the type check turns up. List removed exports in the PR.
**Acceptance**
- A PR touching only `.github/workflows/ci.yml`, a `Dockerfile`, `docker-compose.yml`, `main.tf` or `charts/app/values.yaml` gets no R006/R011 finding and no CI/CD or Infrastructure area. A secret added in any of them is still flagged (R007). `ENV NODE_ENV=production` in a Dockerfile is still R009.
- No reference to R006, R011, `CI_PATHS` or `INFRA_PATHS` left in `lib/` or `app/` outside tests.
- `npm run check`, `npx tsc --noEmit` pass. Tests that break are listed in the PR for kimchi (expected: `rules.R006.test.ts` and `rules.R011.test.ts` deleted, and R006/R011 cases in `schemas.common`, `findings.ids`, `findings.lines`, `aggregate`, `rules.R018` and `areas` tests).
**Tester follow-up:** kimchi removes or rewrites those tests and adds the acceptance cases above. Also `AffectedAreas.test.tsx` (lines 36, 41: a "CI/CD" area) and `RiskIndicator.test.tsx` (line 53: a "CI/CD workflow modified" finding): hand-built fixtures that may still pass but describe a retired rule; switch them to rules that remain. Test PR merges right after.
**Docs (mochi, done 2026-12-03):** README rule table (R006 and R011 retired), AGENTS.md Language Scope and Key Decisions 6, 13 and 16, KNOWN-LIMITATIONS (R011 section), REGEX-INVENTORY (retired numbers), SPRINT7 "never sent" list, ROADMAP, TESTING.md if it names them.
**Order:** boba, after opening P18's PR; independent of P9 (#62).

## Site: GitHub Pages (urgent, done outside the sprint flow)
**Removed 2026-12-04 (user):** "github pages can now go since we have live site." The files are deleted on `sprint-6`; the user unpublishes the site in the repo settings.

`docs/index.html`, `docs/site.css`, `docs/.nojekyll`, served from main `/docs` at https://paulleephp.github.io/pr-intelligence/ (PR #36 into main, takoyaki). Decisions: a light mode was designed for the site (the style guide is dark-only): the header band stays dark in both modes, and light-mode severity badges use the mark color for border and dot with neutral dark text. Add these values to STYLEGUIDE.md if the app gets a light mode.
