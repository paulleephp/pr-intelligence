import { verboseRegex } from './verbose'

// Blast radius: files left out of the file count and the module spread.

// Jest and Vitest snapshots: a `.snap` file, or anything in a `__snapshots__` folder.
export const SNAPSHOT_PATTERNS: readonly RegExp[] = [
  /\.snap$/i,
  // RX-026: a `__snapshots__` folder at the start of the path or after a `/` (any case).
  //   Matches: `src/__snapshots__/data.json`  Doesn't match: `src/snapshots/data.json` (no test)
  //   (blast-radius.file-count.test.ts, blast-radius.spread.test.ts)
  verboseRegex('i')`
    (?: ^ | / )        # start of the path, or after a /
    __snapshots__ /
  `,
]

// Docs: a `.md` or `.mdx` file, or anything under a top-level `docs/` (any case).
export const DOCS_PATTERNS: readonly RegExp[] = [/\.mdx?$/i, /^docs\//i]

// RX-028: a `fixture` or `fixtures` folder at the start of the path or after a `/` (any case).
//   Matches: `lib/__tests__/fixtures/rules.ts`, `src/fixture/keys.ts` (no test)
//   Doesn't match: `src/fixtures.ts` (no test)  (blast-radius.*.test.ts)
export const FIXTURE_PATTERN = verboseRegex('i')`
  (?: ^ | / )          # start of the path, or after a /
  fixtures? /          # fixture or fixtures, as a folder
`
