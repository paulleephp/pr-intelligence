import { TOOL_CONFIG_NAMES } from '../constants/file-kind'
import { verboseRegex } from './verbose'

// The one definition of test, fixture and tool-config files (S8-C25, the user, 2026-12-31).
// Each runs on the path as GitHub sends it, in any case. Helpers: util/file-kind.ts.

// A test folder anywhere in the path.
//   Matches: `src/__tests__/a.ts`, `packages/api/test/a.ts`, `Tests/a.ts`, `e2e/a.ts`
//   Doesn't match: `src/contest/entry.ts`, `src/testing.ts`  (file-kind.test.ts)
export const TEST_FOLDER = verboseRegex('i')`
  (?: ^ | / )                        # start of the path, or after a /
  (?: __tests__ | tests? | e2e ) /   # one of the test folders
`

// A `.test.` or `.spec.` file name.
//   Matches: `src/auth/login.spec.tsx`, `src/A.Test.ts`
//   Doesn't match: `src/protest.ts`, `src/test-utils.ts`  (file-kind.test.ts)
export const TEST_FILE_NAME = verboseRegex('i')`
  \. (?: test | spec ) \.   # .test. or .spec.
  [^/]+ $                   # then the rest of the file name
`

// A fixture folder anywhere in the path.
//   Matches: `src/fixture/keys.ts`, `src/__fixtures__/a.ts`
//   Doesn't match: `src/fixtures.ts`  (file-kind.test.ts)
export const FIXTURE_FOLDER = verboseRegex('i')`
  (?: ^ | / )                           # start of the path, or after a /
  (?: __fixtures__ | fixtures? ) /      # one of the fixture folders
`

// A known tool's config file (`vite.config.ts`, `eslint.config.mjs`), a `.namerc` file (maybe with
// an extension), a `tsconfig` JSON file or a Dockerfile. An unknown `name.config.*` isn't one.
//   Matches: `vite.config.ts`, `.eslintrc.js`, `.babelrc`, `tsconfig.build.json`, `Dockerfile`
//   Doesn't match: `src/app.config.ts`, `next.config.helper.ts`, `src/rc-slider.tsx`
//   (file-kind.test.ts)
export const TOOL_CONFIG_FILE = verboseRegex('i')`
  (?: ^ | / )                                   # the name starts the path or follows a /
  (?: (?: ${TOOL_CONFIG_NAMES.join('|')} )      # a known tool's name
      \. config \. [^./]+                       #   then .config and one extension
    | \. [^/]*rc (?: \. [^/]+ )?                # .namerc, maybe with an extension
    | tsconfig (?: \. [\w-]+ )? \.json          # tsconfig.json, maybe tsconfig.build.json
    | dockerfile (?: \. [\w-]+ )?               # Dockerfile, maybe Dockerfile.dev
  ) $
`
