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

### 13. Regex Comments

Every non-trivial regex gets a numbered comment in the same PR that adds or changes it:

```ts
// RX-012: <what it matches, in plain words>.
//   Matches: <example>. Doesn't match: <example>. (<test file>)
```

Take the next free number from `planning/REGEX-INVENTORY.md` and list it in the PR body as `RX-nnn  file:line  one-line summary`, so mochi can add it to the inventory. This holds until the regex refactor (POLISH-TASKS P15) decides whether the numbers stay.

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
