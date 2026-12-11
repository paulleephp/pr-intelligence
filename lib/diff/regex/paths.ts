import { OPTIONAL_SUFFIX } from './common'
import { verboseRegex } from './verbose'

// Path rules: R001 (auth), R003/R004 (migrations), R009 (config files), R010 (tests),
// R014 (security), and the test-file check used by blast radius.

// Lookahead; a path keyword ends at `/`, `.`, `_`, `-`, a digit, the end of the path, or
//   a capital after a lowercase letter (camelCase). Shared by the auth and security patterns.
//   Matches after: `Auth` in `AuthProvider.tsx`, `oauth` in `oauth2/`
//   Doesn't match after: `auth` in `author.ts`
const KEYWORD_END = verboseRegex`
  (?=                    # the keyword ends at:
    [/._\-0-9]           #   a separator or a digit (oauth2/)
    | $                  #   or the end of the path
    | (?<=[a-z]) [A-Z]   #   or a capital after a lowercase letter (AuthProvider)
  )
`

// `/`, then one of the names in any case, then the end of the keyword
//   (KEYWORD_END). Only the names ignore case: `(?i: … )` applies the `i` flag to that group
//   alone, because KEYWORD_END's camelCase check needs case (with `i` on the whole regex,
//   `author` would match `auth`). Inline flags need Node 23+; the API server runs Node 26.
//   Matches: `/Login` in `/src/components/LoginForm.tsx`
//   Doesn't match: `/author.ts`
const keywordSegment = (names: readonly string[]): RegExp => verboseRegex`
  /                          # start of a path segment
  (?i: ${names.join('|')} )  # one of the names, in any case
  ${KEYWORD_END}             # case-sensitive: the camelCase check needs it
`

// A folder whose whole name is one of the names (the path is lowercased first).
//   Matches: `/migrations/`  Doesn't match: `/data-migrations/`
const directory = (names: readonly string[]): RegExp => verboseRegex`
  / (?: ${names.join('|')} ) /
`

export const AUTH_PATHS: readonly RegExp[] = [
  // R001: an auth keyword starting a path segment (keywordSegment).
  //   Matches: `/src/sessionStore.ts`  Doesn't match: `/src/Sessionless.ts`
  //   See KNOWN-LIMITATIONS: a keyword mid-name (`useAuth.ts`) or before an acronym is missed.
  keywordSegment([
    'auth',
    'authn',
    'authz',
    'authentication',
    'authorization',
    'oauth',
    'sso',
    'login',
    'logout',
    'sessions?',
    'permissions?',
    'access-control',
    'rbac',
  ]),
]

// A JS/TS config extension: `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts`. Shared by the
//   webpack and Next.js config names.
//   Matches: `.mjs` in `next.config.mjs`  Doesn't match: `.md` in `webpack.md`
const CONFIG_EXTENSION = verboseRegex`
  \. [cm]? [jt]s
`

export const CONFIG_FILE_PATTERNS: readonly RegExp[] = [
  // A `.env` file name, optionally with a suffix such as `.production`.
  //   Matches: `.env.production`  Doesn't match: `.envrc.example.md`
  verboseRegex`^ \.env ${OPTIONAL_SUFFIX} $`,
  // A `tsconfig.json` file name, optionally with a suffix such as `.build`.
  //   Matches: `tsconfig.build.json`
  //   Doesn't match: `tsconfig.json.bak`
  verboseRegex`^ tsconfig ${OPTIONAL_SUFFIX} \.json $`,
  // A `webpack.config` file name with a JS/TS extension.
  //   Matches: `webpack.config.ts`  Doesn't match: `webpack.md`
  verboseRegex`^ webpack\.config ${CONFIG_EXTENSION} $`,
  // A `next.config` file name with a JS/TS extension.
  //   Matches: `next.config.mjs`  Doesn't match: `next.config.helper.ts`
  verboseRegex`^ next\.config ${CONFIG_EXTENSION} $`,
  // A Dockerfile name, optionally with a suffix such as `.dev`.
  //   Matches: `dockerfile.dev`  Doesn't match: `dockerfile-guide.md`
  verboseRegex`^ dockerfile ${OPTIONAL_SUFFIX} $`,
  /^\.npmrc$/,
]

export const SECURITY_PATHS: readonly RegExp[] = [
  // R014: a security keyword starting a path segment (keywordSegment).
  //   Matches: `/src/EncryptionService.ts`  Doesn't match: `/src/securities/bond.ts`
  keywordSegment(['security', 'cryptography', 'crypto', 'encryption']),
]

export const TEST_PATHS: readonly RegExp[] = [
  // A __tests__, test, tests, e2e, fixture or fixtures folder (directory).
  //   Matches: `/src/fixture/keys.ts`
  //   Doesn't match: `/src/contest/entry.ts`
  directory(['__tests__', 'tests?', 'e2e', 'fixtures?']),
  // A `.test.` or `.spec.` file name with an extension.
  //   Matches: `/src/__tests__/billing.test.ts`
  //   Doesn't match: `/src/testing.ts`
  verboseRegex`
    \. (?: test | spec ) \.   # .test. or .spec.
    [\w]+ $                   # then an extension
  `,
]

export const TEST_FILE_PATTERNS: readonly RegExp[] = [
  // A `.test.` or `.spec.` file name (any case).
  //   Matches: `src/auth/login.spec.tsx`
  //   Doesn't match: `src/protest.ts`
  verboseRegex('i')`
    \. (?: test | spec ) \.   # .test. or .spec.
    [^/]+ $                   # then the rest of the file name
  `,
  // A __tests__, test, tests or e2e folder at the start of the path or after a `/`.
  //   Matches: `packages/api/test/a.ts`
  //   Doesn't match: `src/contest/entry.ts`
  verboseRegex('i')`
    (?: ^ | / )                        # start of the path, or after a /
    (?: __tests__ | tests? | e2e ) /   # one of the test folders
  `,
]

// R003/R004: a migration or migrations folder (directory).
//   Matches: `/db/migrations/001_init.sql`
//   Doesn't match: `/docs/migrations.md`
export const MIGRATION_PATHS: readonly RegExp[] = [directory(['migrations?'])]
