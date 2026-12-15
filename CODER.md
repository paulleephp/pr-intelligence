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
- There are two type folders: `lib/types/` and the root `types/` (holds `types/pr/metdata.ts`, misspelled, and `types/ui/report.ts`). tsconfig resolves `@/types/...` against both. Put new backend types in `lib/types/`; don't merge the folders or rename `metdata.ts` until asked, since tests import from both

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

- Centralize repeated response patterns in `lib/response.ts`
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

### 12. Use optional chaining

### 13. Regexes: `verboseRegex` and numbered comments (user, 2026-12-08, #134)

**Every non-trivial regex is written with `verboseRegex`** (`lib/diff/regex/verbose.ts`), the standard set by #134. Whitespace and newlines are ignored and `# …` starts a comment, so each piece of the pattern sits on its own line and says what it does. Model files: `lib/diff/regex/prod-config.ts` and `PR_URL_REGEX` in `lib/url.ts`.

```ts
const quote = String.raw`["'\`]?` // shared piece, reused with ${}

// RX-002
//   Matches: `NODE_ENV=production`  Doesn't match: `if (env.NODE_ENV == "production") {}`
//   (rules.R009.test.ts)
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
- **Short regexes too (user, 2026-12-11, #144):** a one-line regex that gets a number is still written over several lines, one commented piece per line (e.g. RX-080 in `lib/diff/regex/secret/file-kinds.ts`: `\. (?: sh | bash | zsh )` on one line, `$` on the next).
- **`|` on its own line (user, 2026-12-11, #144):** in an alternation of patterns, each `|` sits on a line of its own between the alternatives, not at the start of the next one ("leaving | on its own line improves readability"). A plain word list such as `true | false | null` stays on one line.
- **Groups and lookarounds open on their own line (user, 2026-12-11, #144):** not `(?! a b c )   # …` on one line, but `(?!` on its own line, one commented part per line, then `)`. Example: `BARE_VALUE` and `NOT_UNION` in `lib/diff/regex/secret/literals.ts`. A lookaround around a single named piece, such as `(?! ${DOTTED_REFERENCE} )`, stays on one line.
- **Escape `.`** when you mean a dot (`github\.com`); in a verbose pattern an unescaped dot is just as much a wildcard as in a one-liner.
- **Named pieces only when shared (user, 2026-12-08):** a piece used by two or more regexes is a named constant (`quote` above), interpolated with `${}`. A piece used by only one regex is written inline in that regex, with its own comments, not as a separate constant. A piece can be a string or a `RegExp`; a `RegExp` is pasted in as its `.source`. **A piece that would silently change the pattern throws when the regex is built:** a `RegExp` with flags (they'd be dropped), or a piece containing whitespace or starting with `#` (the cleanup would strip it).
- **Files (user, 2026-12-08):** regexes live in `lib/diff/regex/<topic>.ts`. A piece shared within one topic stays private (not exported) in that topic's file. A piece shared across topics goes in `lib/diff/regex/common.ts`. A piece likely to be shared across topics later may go there early (user, 2026-12-09: `["']`, used today only in `dependency.ts`, #142; the secret rules are expected to use it once converted). Names in #144 (user, 2026-12-11): `SHELL_QUOTE` is `["']` (Gemfile and Gradle lines in `dependency.ts`), and `QUOTE` is ``["'`]`` (it was `QUOTE_OR_BACKTICK`).
- **Regex files hold regexes only (user, 2026-12-11, #144):** no selection logic in `lib/diff/regex/`, such as a function that picks a regex by file kind. Write one regex per case (e.g. `LITERAL_AFTER`, one per file kind, in `lib/diff/regex/secret/literals.ts`) and keep the choosing in the code that uses them. **Don't use a regex where a plain list does the job:** a fixed set of names or kinds is a list (e.g. `SECRET_FILE_KINDS` in `lib/diff/constants/secret/rule-builders.ts`), not an alternation.
- **Case-insensitive parts (user, 2026-12-09):** when only part of a regex should ignore case, put that part in an inline `(?i: … )` group instead of the `i` flag or `[aA]` classes (e.g. `keywordSegment` in `lib/diff/regex/paths.ts`, #143, whose camelCase check needs case). Inline flags need Node 23+; `.nvmrc` pins Node 26, and `lib/diff/regex/` runs only in the API server. Don't use them in code that ships to the browser (`app/`, or anything `app/` imports, such as `lib/url.ts` or `lib/diff/constants/file.ts`) without checking browser support. (Chrome 125, Firefox 132; an unsupported inline flag makes the whole module fail to parse, and tsc doesn't warn.) Without the `u` flag the case folding is ASCII-only, which is what we want; adding `u` makes `ſ` match `s` and the Kelvin sign match `k`, so don't combine them without thinking it through.
- **Existing regexes are converted a few at a time** in small refactor tasks the user assigns to boba (P15). A conversion must not change behaviour: same matches, same flags. A behaviour change found on the way is a separate, briefed change. Until a regex is converted, leave it as it is; the `biome-ignore … will be replaced with verboseRegex` lines mark ones still to do.

**Comment and number.** Every non-trivial regex has a numbered comment above it, added in the same PR that adds or changes the regex: `RX-nnn`, a match and a non-match example, and the test file (format in the example above). **The comment above doesn't repeat the inline `# …` comments (user, 2026-12-11, #144).** They already say what each piece matches, so the outer comment adds only what they don't: a reason or context (why the regex exists, why a case is left out). With nothing to add, the number stands alone on its line (`// RX-074`), followed by the examples and test file. A regex without inline comments (not yet converted) keeps a plain-words summary after the number. Conversions merged before this rule (#142, #143) still repeat the inline comments in places; boba cleans them up later (user, 2026-12-12; POLISH-TASKS.md P15). **Next number:** one above the highest ever used, **RX-131** as of 2026-12-15 (RX-130 is the highest, #164). Numbers are never reused, and removed numbers no longer appear in the code, so don't take the highest one you can find there; tell mochi the new highest when you add one, and mochi updates this line. (The regex inventory file was deleted on 2026-12-12, user: "Most of our cleanup is done"; the numbers in the code are the record.) **Converting a regex keeps its number (user, 2026-12-08).** Only the user removes a number, while reviewing that regex by hand; a regex without a number has been reviewed. When single-use pieces are folded into one regex, its comment lists all their numbers (e.g. `RX-006, RX-007, RX-008`). **Export it from `lib/diff` (#155, 2026-12-15).** A regex exported from a module under `lib/diff` is timed on long inputs by `lib/__tests__/regex.backtracking.test.ts` automatically. A new module that matches file paths has to be added to that test's `PATH_MODULES` (tell kimchi).

**Trivial, so no comment and no number:** a plain word, a literal path or file extension, or any regex under 10 characters between the slashes (user, 2026-12-03), e.g. `/\s/`, `/^\.npmrc$/`. Existing numbers on short regexes stay.

### 14. Class Names with `cn()` (user, 2026-12-06)
- **New components** build their `className` with `cn()` from `app/components/_lib/cn.ts` (`clsx` + `tailwind-merge`), not template strings.
- **When you edit a component's styles,** switch that component to `cn()` in the same change. Don't rewrite components whose styles you aren't touching.
- Long class lists go in short, commented groups. Conditional classes use `cn()`'s `cond && "…"` form.
- `tailwind-merge` doesn't know this project's custom tokens (`border-7`, `bg-inset`, `rounded-control`, …). When a list mixes custom tokens with classes that could clash, check that none is dropped (the reviewer checks too).

### 15. Workflow Gotchas

- Commit and stage only when asked. Delete files with plain `rm`, not `git rm --cached` (that stages the deletion); check `git diff --cached --name-only` is empty afterwards
- For full test results run `npx vitest run --reporter=json --outputFile=<tmp>/r.json` and parse the JSON. Console output inside tests is suppressed, so a throwaway probe test must write to a file and be deleted afterwards
- An `it.fails` test failing with "Expect test to fail" means the bug is fixed. Ask the tester to switch it to `it`; coders don't edit test files
- A tsc error in `.next/types/validator.ts` about a missing route is stale `next dev` output, not a source error. Restart `next dev` or delete `.next/types`
