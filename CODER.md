## Coder Standards for PR Intelligence

### 1. Third-party API Calls in Separate Files

- All external API integrations (GitHub, OpenAI, etc.) must be in `lib/{service}/client.ts`
- Example: `lib/github/client.ts` for all Octokit calls
- Import directly from `lib/{service}/client.ts`; do not add re-export barrels such as `lib/github.ts`
- Do not inline API calls in route handlers or components

### 2. Type Safety - Avoid `any` and Inline Types

- Define all custom types in a types folder, never in the file that uses them: backend types in `lib/types/**/*.ts`, frontend UI types in the root `types/**/*.ts` (e.g. `types/ui/report.ts`)
- **Never use inline type definitions** in function parameters or JSX
- Bad: `(label: { name: string; color: string })`
- Good: Extract to `types/github.ts` as `interface PRLabel { ... }` and import it
- This includes function parameters, JSX props, and variable declarations
- Types for `lib/<path>.ts` go in `lib/types/<path>.ts`, mirroring the folder structure (e.g. `AggregateArgs` for `lib/diff/aggregator.ts` lives in `lib/types/diff/aggregator.ts`)
- There are two type folders: `lib/types/` and the root `types/` (holds `types/pr/metadata.ts` and `types/ui/report.ts`). `@/` always means the repo root (tsconfig and Vite agree since S8-C11, #290), so `@/types/...` is the root folder and `@/lib/types/...` the other. Put new backend types in `lib/types/`; don't merge the folders or rename `metdata.ts` until asked, since tests import from both

### 3. Constants - Numeric and String Values

- Define all numeric constants in `lib/constants.ts`
- Separate concerns by domain:
  - `lib/constants.ts` - Generic HTTP statuses, common error messages
  - `lib/{service}/constants.ts` - Service-specific constants (e.g., `lib/github/constants.ts`)
- Always import and use constants instead of hardcoding
- Constants derived from an enum live in the same constants file as the enum (e.g. `DELETED_STATUSES` sits next to `PRFileStatus` in `lib/diff/constants/file.ts`)
- Example error messages:
  - Generic: `"Internal server error. Please try again later."`
  - GitHub-specific: `"GitHub rate limit exceeded or invalid token."`

### 4. Error Messages Organization

- Generic errors in `lib/constants.ts` under `ERROR_MESSAGES`
- Service-specific errors in `lib/{service}/constants.ts` under `{SERVICE}_ERROR_MESSAGES`

### 5. Helper Functions for Repeated Calls

- Centralize repeated response patterns in `server/lib/response.ts`
- Create a helper function instead of duplicating `Response.json()` calls
- Examples: `successResponse()`, `errorResponse()`, `badRequestResponse()`, etc.

### 6. Precompute Values Before Data Object Construction

- **Never call `.map()`, `.filter()`, or other transformations inside data object construction**
- Always precompute values as variables first, then reference them
- Bad:

  ```typescript
  return {
    labels: (data ?? []).map((label) => ({ name: label.name })),
  };
  ```
- Good:

  ```typescript
  const labels = (data ?? []).map((label) => ({ name: label.name }));
  return { labels };
  ```
- This improves readability, debuggability, and makes precomputed values explicit

### 7. Console Error Logging

- **Always `console.error()` any caught error object**
- Never leave errors unused or swallowed silently
- Include context in the log message
- Example: `console.error("Failed to fetch PR data:", error);`

### 8. File Size Limits

- Keep each file under 150 lines if possible
- If a file exceeds 150 lines, split it into smaller, focused modules
- Example split: `components/Header.tsx`, `components/Footer.tsx`, `components/PRForm.tsx`

### 9. No Nested Try-Catch Blocks

- Flatten error handling using early returns and conditional branching
- Leave a blank line after every `return` that isn't the function's last line: after a one-line `if (…) return …` and after an `if` block that ends in a return, the next statement starts after a blank line (the user, 2026-12-29). This holds in a run of one-line guards too: each `if (…) return …` gets its own blank line, not just the last one (the user, 2026-12-30). Older code is fixed file by file: a PR adds the missing blank lines in the files it changes, in a commit that adds only blank lines; there's no separate cleanup (the user, 2026-12-30)
- Create wrapper functions to handle and transform errors

### 10. Export Types Alongside Interfaces

- Export types used by external files from the types folders (`lib/types/` or `types/`, see #2)
- Keep types co-located with their domain. Example: `types/github.ts` exports `PRMetadata`, `ChangedFile`, `PRLabel`, `PRAnalysisResponse`

### 11. Typescript Syntaxes
- Avoid duplicate export. This results in typescript compiler error
  - Example:
  ```typescript
  export type FileStatus = "added"
  ...
  export { FileStatus }
  ```
- Use `import type` when importing type
- **A string literal that contains `'` or `"` uses backticks where that reads better** (the user, 2026-12-30), so the quotes inside need no escaping and stand out less: UI text such as `` `Can't find "main"` ``, or a test's `` `+const token = "abcd1234";` ``. Not for strings that contain a backtick or `${` meant as text, import paths, type literals or JSX attributes. Biome's `noUnusedTemplateLiteral` allows it. It applies to the strings a PR writes or changes; a PR doesn't convert the other strings in the files it touches (the user, 2026-12-30).

### 12. Use optional chaining

### 13. Regexes: `verboseRegex` and comments (user, 2026-12-08, #134)

**Every non-trivial regex is written with `verboseRegex`** (`lib/diff/regex/verbose.ts`), the standard set by #134. Whitespace and newlines are ignored and `# …` starts a comment, so each piece of the pattern sits on its own line and says what it does. Model files: `lib/diff/regex/prod-config.ts` and `PR_URL_REGEX` in `lib/url.ts`.

```ts
const quote = String.raw`["'\`]?` // shared piece, reused with ${}

const nodeEnvRegex = verboseRegex('i')`
  \b NODE_ENV            # the name, as a whole word
  (?:                    # separator:
    \s*                  #   any spaces,
    (?:
      :                  #   ':'
      |
      =(?!=)             #   or a single '=' (not '==')
    )
    \s*                  #   then any spaces
    |
    \s+                  #   or at least one space
  )
  ${quote}               # optional quote
  prod(?:uction)?        # prod or production
  \b
`
```

- Flags go in the first call: `verboseRegex('gi')`…``. With no flags, use the tag directly: `verboseRegex`…``.
- **A literal space is written `\x20`:** all whitespace is stripped, escaped or not, so `\ ` doesn't work. **A `#` at the start of a line or after whitespace starts a comment**, so write it `\#` there; elsewhere (e.g. `[/?#]`) it's kept as is. `\#` and `` \` `` rely on the regex having no `u` or `v` flag (with either, they're a SyntaxError).
- **Short regexes too (user, 2026-12-11, #144):** a short regex is still written over several lines, one commented piece per line (e.g. the shell file kind in `lib/diff/regex/secret/file-kinds.ts`: `\. (?: sh | bash | zsh )` on one line, `$` on the next).
- **`|` on its own line (user, 2026-12-11, #144):** in an alternation of patterns, each `|` sits on a line of its own between the alternatives, not at the start of the next one ("leaving | on its own line improves readability"). A plain word list such as `true | false | null` stays on one line.
- **Groups and lookarounds open on their own line (user, 2026-12-11, #144):** not `(?! a b c )   # …` on one line, but `(?!` on its own line, one commented part per line, then `)`. Example: `BARE_VALUE` and `NOT_UNION` in `lib/diff/regex/secret/literals.ts`. A lookaround around a single named piece, such as `(?! ${DOTTED_REFERENCE} )`, stays on one line.
- **Escape `.`** when you mean a dot (`github\.com`); in a verbose pattern an unescaped dot is just as much a wildcard as in a one-liner.
- **Named pieces only when shared (user, 2026-12-08):** a piece used by two or more regexes is a named constant (`quote` above), interpolated with `${}`. A piece used by only one regex is written inline in that regex, with its own comments, not as a separate constant. A piece can be a string or a `RegExp`; a `RegExp` is pasted in as its `.source`. **A piece that would silently change the pattern throws when the regex is built:** a `RegExp` with flags (they'd be dropped), or a piece containing whitespace or starting with `#` (the cleanup would strip it).
- **Files (user, 2026-12-08):** regexes live in `lib/diff/regex/<topic>.ts`. A piece shared within one topic stays private (not exported) in that topic's file. A piece shared across topics goes in `lib/diff/regex/common.ts`. A piece likely to be shared across topics later may go there early (user, 2026-12-09: `["']`, used today only in `dependency.ts`, #142; the secret rules are expected to use it once converted). Names in #144 (user, 2026-12-11): `SHELL_QUOTE` is `["']` (Gemfile and Gradle lines in `dependency.ts`), and `QUOTE` is ``["'`]`` (it was `QUOTE_OR_BACKTICK`).
- **Regex files hold regexes only (user, 2026-12-11, #144):** no selection logic in `lib/diff/regex/`, such as a function that picks a regex by file kind. Write one regex per case (e.g. `LITERAL_AFTER`, one per file kind, in `lib/diff/regex/secret/literals.ts`) and keep the choosing in the code that uses them. **Don't use a regex where a plain list does the job:** a fixed set of names or kinds is a list (e.g. `SECRET_FILE_KINDS` in `lib/diff/constants/secret/rule-builders.ts`), not an alternation.
- **Case-insensitive parts (user, 2026-12-09):** when only part of a regex should ignore case, put that part in an inline `(?i: … )` group instead of the `i` flag or `[aA]` classes (e.g. `keywordSegment` in `lib/diff/regex/paths.ts`, #143, whose camelCase check needs case). Inline flags need Node 23+; `.nvmrc` pins Node 26, and `lib/diff/regex/` runs only in the API server. Don't use them in code that ships to the browser (`app/`, or anything `app/` imports, such as `lib/url.ts` or `lib/diff/constants/file.ts`) without checking browser support. (Chrome 125, Firefox 132; an unsupported inline flag makes the whole module fail to parse, and tsc doesn't warn.) Without the `u` flag the case folding is ASCII-only, which is what we want; adding `u` makes `ſ` match `s` and the Kelvin sign match `k`, so don't combine them without thinking it through.
- **Conversions are finished (P15, #172, 2026-12-17).** Changing an existing regex's layout or comments must not change behaviour: same matches, same flags. A behaviour change is a separate, briefed change.

**Comment.** The inline `# …` comments say what each piece matches. **No examples by default (user, 2026-12-17):** don't add Matches / Doesn't match examples or the test file above a regex unless the user asks for them. **No `RX-nnn` numbers (user, 2026-12-16):** the user cleared them all, and #172 removed the last ones (2026-12-17). Don't add numbers. **The comment above doesn't repeat the inline `# …` comments (user, 2026-12-11, #144).** They already say what each piece matches, so a reason goes inline too, next to the piece it explains (user, 2026-12-17: e.g. why `sk_test_` isn't matched). A comment above the regex is only for context about the whole regex, and is optional. **Export it from `lib/diff` (#155, 2026-12-15).** A regex exported from a module under `lib/diff` is timed on long inputs by `lib/__tests__/regex.backtracking.test.ts` automatically. A new module that matches file paths has to be added to that test's `PATH_MODULES` (tell kimchi).

**Trivial, so no comment:** a plain word, a literal path or file extension, or any regex under 10 characters between the slashes (user, 2026-12-03), e.g. `/\s/`, `/^\.npmrc$/`.

### 14. Class Names with `cn()` (user, 2026-12-06)
- **New components** build their `className` with `cn()` from `app/components/_lib/cn.ts` (`clsx` + `tailwind-merge`), not template strings.
- **When you edit a component's styles,** switch that component to `cn()` in the same change. Don't rewrite components whose styles you aren't touching.
- Long class lists go in short, commented groups. Conditional classes use `cn()`'s `cond && "…"` form.
- `tailwind-merge` doesn't know this project's custom tokens (`border-7`, `bg-inset`, `rounded-control`, …). When a list mixes custom tokens with classes that could clash, check that none is dropped (the reviewer checks too).

### 15. Server-only code stays out of the frontend (S8-C6, #282)
`biome.jsonc` blocks `app/` and `src/`, and the `lib/` code the frontend loads (`lib/shared/`, `lib/types/`, `lib/schemas/` except `rule-eval.ts`, `lib/url.ts`, `lib/api-constants.ts`), from importing `lib/diff`, `lib/github`, `lib/llm` and `lib/rule-eval`. `lib/` itself (outside its tests) imports neither `server/`, `app/` nor `scripts/` (S8-C28): it's the engine plus shared code; the browser client is `app/components/_lib/api.ts`, and the server-only helpers (rate limit, visitor, response) are in `server/lib/`. Values both sides need go in `lib/shared/`. Not caught: a path that steps back in (`../shared/../diff`), and the root `types/` folder, which has no rule (it imports no server code today).

### 17. Comments carry no task IDs, decision IDs or dates (user, 2027-01-01)

A comment says what the code does and why, as it stands: not which task, decision or day it came from. No `S8-C12`, `S7-T1`, `T15`, `P15`, `D16`, PR numbers or `(user, 2026-12-28)` in new or changed comments, in code, tests, config or `design/`. Keep the reason itself ("shared with the frontend, so it lives in lib/shared"), drop the label. Rule IDs (`R03`) and regex numbers (`RX-nnn`, until the user clears them) are not task IDs and stay. Who decided what, and when, lives in `planning/` and git history. **No outdated or unnecessary comments (user, 2027-01-02):** delete a comment that only restates the code (a JSDoc that repeats the name and the types TypeScript already shows, `// return the result`), commented-out code, and a comment about what the code no longer does. Fix a comment that's wrong but whose reason still matters. Keep comments that say why, name a constraint that isn't obvious, or describe a regex piece (§13). Existing comments are cleaned up in S8-C38; until then, only new or changed comments follow this.

### 16. Workflow Gotchas

- Commit and stage only when asked. Delete files with plain `rm`, not `git rm --cached` (that stages the deletion); check `git diff --cached --name-only` is empty afterwards
- For full test results run `pnpm exec vitest run --reporter=json --outputFile=<tmp>/r.json` and parse the JSON. Console output inside tests is suppressed, so a throwaway probe test must write to a file and be deleted afterwards
- An `it.fails` test failing with "Expect test to fail" means the bug is fixed. Ask the tester to switch it to `it`; coders don't edit test files
