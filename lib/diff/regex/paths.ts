import { verboseRegex } from './verbose'

// Path rules: R001 (auth), R003/R004 (migrations), R009 (config files), R010 (tests),
// R014 (security), and the test-file check used by blast radius.

// RX-040: lookahead; a path keyword ends at `/`, `.`, `_`, `-`, a digit, the end of the path, or
//   a capital after a lowercase letter (camelCase). Shared by the auth and security patterns.
//   Matches after: `Auth` in `AuthProvider.tsx`, `oauth` in `oauth2/`
//   Doesn't match after: `auth` in `author.ts`  (rules.R001.test.ts)
const KEYWORD_END = verboseRegex`
  (?=                    # the keyword ends at:
    [/._\-0-9]           #   a separator or a digit (oauth2/)
    | $                  #   or the end of the path
    | (?<=[a-z]) [A-Z]   #   or a capital after a lowercase letter (AuthProvider)
  )
`

// Each name, with every lowercase letter as `[aA]`, so it matches in any case; joined with `|`.
const anyCase = (names: readonly string[]): string =>
  names
    // RX-041: each lowercase letter, which becomes `[aA]` so the keyword matches in any case.
    //   Matches: `a`  Doesn't match: `-`  (no test)
    .map((name) => name.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`))
    .join('|')

// RX-042: `/`, then one of the names in any case, then the end of the keyword (KEYWORD_END).
//   Matches: `/Login` in `/src/components/LoginForm.tsx`
//   Doesn't match: `/author.ts`  (rules.R001.test.ts)
const keywordSegment = (names: readonly string[]): RegExp => verboseRegex`
  /                       # start of a path segment
  (?: ${anyCase(names)} )  # one of the names, in any case
  ${KEYWORD_END}
`

// RX-043: a folder whose whole name is one of the names (the path is lowercased first).
//   Matches: `/migrations/`  Doesn't match: `/data-migrations/`  (rules.R003.test.ts)
const directory = (names: readonly string[]): RegExp => verboseRegex`
  / (?: ${names.join('|')} ) /
`

export const AUTH_PATHS: readonly RegExp[] = [
  // RX-044: R001: an auth keyword starting a path segment (keywordSegment).
  //   Matches: `/src/sessionStore.ts`  Doesn't match: `/src/Sessionless.ts`  (rules.R001.test.ts)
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

// RX-119: an optional suffix such as `.production` or `.build`. Shared by the `.env`, tsconfig
//   and Dockerfile names.
//   Matches: `.production` in `.env.production`  Doesn't match: `rc` in `.envrc`
//   (rules.R009.test.ts)
const OPTIONAL_SUFFIX = verboseRegex`
  (?: \. [\w-]+ )?
`

// RX-120: a JS/TS config extension: `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts`. Shared by the
//   webpack and Next.js config names.
//   Matches: `.mjs` in `next.config.mjs`  Doesn't match: `.md` in `webpack.md`
//   (rules.R009.test.ts)
const CONFIG_EXTENSION = verboseRegex`
  \. [cm]? [jt]s
`

export const CONFIG_FILE_PATTERNS: readonly RegExp[] = [
  // RX-048: a `.env` file name, optionally with a suffix such as `.production`.
  //   Matches: `.env.production`  Doesn't match: `.envrc.example.md`  (rules.R009.test.ts)
  verboseRegex`^ \.env ${OPTIONAL_SUFFIX} $`,
  // RX-049: a `tsconfig.json` file name, optionally with a suffix such as `.build`.
  //   Matches: `tsconfig.build.json`  (rules.R009.test.ts)
  //   Doesn't match: `tsconfig.json.bak` (no test)
  verboseRegex`^ tsconfig ${OPTIONAL_SUFFIX} \.json $`,
  // RX-050: a `webpack.config` file name with a JS/TS extension.
  //   Matches: `webpack.config.ts`  Doesn't match: `webpack.md`  (rules.R009.test.ts)
  verboseRegex`^ webpack\.config ${CONFIG_EXTENSION} $`,
  // RX-051: a `next.config` file name with a JS/TS extension.
  //   Matches: `next.config.mjs`  Doesn't match: `next.config.helper.ts`  (rules.R009.test.ts)
  verboseRegex`^ next\.config ${CONFIG_EXTENSION} $`,
  // RX-052: a Dockerfile name, optionally with a suffix such as `.dev`.
  //   Matches: `dockerfile.dev`  Doesn't match: `dockerfile-guide.md`  (no test)
  verboseRegex`^ dockerfile ${OPTIONAL_SUFFIX} $`,
  /^\.npmrc$/,
]

export const SECURITY_PATHS: readonly RegExp[] = [
  // RX-053: R014: a security keyword starting a path segment (keywordSegment).
  //   Matches: `/src/EncryptionService.ts`  Doesn't match: `/src/securities/bond.ts`
  //   (rules.R014.test.ts)
  keywordSegment(['security', 'cryptography', 'crypto', 'encryption']),
]

export const TEST_PATHS: readonly RegExp[] = [
  // RX-057: a __tests__, test, tests, e2e, fixture or fixtures folder (directory).
  //   Matches: `/src/fixture/keys.ts`  (rules.R010.test.ts)
  //   Doesn't match: `/src/contest/entry.ts` (no test)
  directory(['__tests__', 'tests?', 'e2e', 'fixtures?']),
  // RX-058: a `.test.` or `.spec.` file name with an extension.
  //   Matches: `/src/__tests__/billing.test.ts`  (rules.R010.test.ts)
  //   Doesn't match: `/src/testing.ts` (no test)
  verboseRegex`
    \. (?: test | spec ) \.   # .test. or .spec.
    [\w]+ $                   # then an extension
  `,
]

export const TEST_FILE_PATTERNS: readonly RegExp[] = [
  // RX-059: a `.test.` or `.spec.` file name (any case).
  //   Matches: `src/auth/login.spec.tsx`
  //   Doesn't match: `src/protest.ts`  (blast-radius.spread.test.ts)
  verboseRegex('i')`
    \. (?: test | spec ) \.   # .test. or .spec.
    [^/]+ $                   # then the rest of the file name
  `,
  // RX-060: a __tests__, test, tests or e2e folder at the start of the path or after a `/`.
  //   Matches: `packages/api/test/a.ts`  (blast-radius.test-signal.test.ts)
  //   Doesn't match: `src/contest/entry.ts`  (blast-radius.spread.test.ts)
  verboseRegex('i')`
    (?: ^ | / )                        # start of the path, or after a /
    (?: __tests__ | tests? | e2e ) /   # one of the test folders
  `,
]

// RX-061: R003/R004: a migration or migrations folder (directory).
//   Matches: `/db/migrations/001_init.sql`
//   Doesn't match: `/docs/migrations.md`  (rules.R003.test.ts)
export const MIGRATION_PATHS: readonly RegExp[] = [directory(['migrations?'])]
