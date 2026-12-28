import { verboseRegex } from './verbose'

// Path rules R01 (auth), R05 (tests) and R08 (security), the test-file check used by blast
// radius, and the kinds of the files-to-review list (files-to-review.ts). The path is lowercased
// and starts with `/`, except where a pattern says it runs on the file name.

// Used by the `.env`, tsconfig, Dockerfile and docker-compose names.
//   Matches: `.production` in `.env.production`  Doesn't match: `rc` in `.envrc`
const OPTIONAL_SUFFIX = verboseRegex`
  (?:          # an optional suffix:
    \.         #   a dot
    [\w-]+     #   then letters, digits, _ or -, such as production or build
  )?
`

// Lookahead; a path keyword ends at `/`, `.`, `_`, `-`, `)`, a digit, the end of the path, or
//   a capital after a lowercase letter (camelCase). Shared by the auth and security patterns.
//   Matches after: `Auth` in `AuthProvider.tsx`, `oauth` in `oauth2/`, `auth` in `(auth)/`
//   Doesn't match after: `auth` in `author.ts`
const KEYWORD_END = verboseRegex`
  (?=                    # the keyword ends at:
    [/._\-0-9)]          #   a separator, a digit (oauth2/) or a route group's )
    | $                  #   or the end of the path
    | (?<=[a-z]) [A-Z]   #   or a capital after a lowercase letter (AuthProvider)
  )
`

// The start of a path segment. Used by the security keywords.
const SEGMENT_START = verboseRegex`/`

// Where an auth keyword may start (S7-T39): a path segment, a Next.js route group, or a capital
//   after a lowercase letter or digit mid-name. The last one also flags names such as
//   `useSessionStorage.ts` (user, 2026-12-18).
//   Matches before: `auth` in `/app/(auth)/`, `Auth` in `/useAuth.ts`, `Session` in `/getSession.ts`
//   Doesn't match before: `auth` in `/author.ts` (the keyword check fails), `session` in `/mysession.ts`
const AUTH_KEYWORD_START = verboseRegex`
  (?:
    / \(?                       # start of a path segment, or of a route group: /(auth)
    | (?<= [a-z0-9] ) (?= [A-Z] ) # or mid-name, at a capital after a lowercase letter or digit
  )
`

// `/`, then one of the names in any case, then the end of the keyword
//   (KEYWORD_END). Only the names ignore case: `(?i: … )` applies the `i` flag to that group
//   alone, because KEYWORD_END's camelCase check needs case (with `i` on the whole regex,
//   `author` would match `auth`). Inline flags need Node 23+; the API server runs Node 26.
//   Matches: `/Login` in `/src/components/LoginForm.tsx`
//   Doesn't match: `/author.ts`
const keywordSegment = (names: readonly string[], start = SEGMENT_START): RegExp => verboseRegex`
  ${start}                   # where a keyword may start
  (?i: ${names.join('|')} )  # one of the names, in any case
  ${KEYWORD_END}             # case-sensitive: the camelCase check needs it
`

// A folder whose whole name is one of the names (the path is lowercased first).
//   Matches: `/migrations/`  Doesn't match: `/data-migrations/`
const directory = (names: readonly string[]): RegExp => verboseRegex`
  / (?: ${names.join('|')} ) /
`

export const AUTH_PATHS: readonly RegExp[] = [
  // R01: an auth keyword starting a path segment, a route group or a camelCase word.
  //   Matches: `/src/sessionStore.ts`, `/app/(sign-in)/page.tsx`, `/src/hooks/useAuth.ts`
  //   Doesn't match: `/src/Sessionless.ts`, `/src/author.ts`
  //   See KNOWN-LIMITATIONS: a keyword before an acronym (`SSOConfig.ts`) is missed.
  keywordSegment(
    [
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
      'sign-?in',
      'sign-?up',
    ],
    AUTH_KEYWORD_START,
  ),
]

// A JS/TS config extension: `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts`. Shared by the
//   webpack and Next.js config names.
//   Matches: `.mjs` in `next.config.mjs`  Doesn't match: `.md` in `webpack.md`
const CONFIG_EXTENSION = verboseRegex`
  \. [cm]? [jt]s
`

// A `.env` file name, optionally with a suffix such as `.production`. Runs on the file name.
//   Matches: `.env.production`  Doesn't match: `.envrc.example.md`
export const ENV_FILE_PATTERN = verboseRegex`
  ^ \.env               # .env at the start of the name
  ${OPTIONAL_SUFFIX}    # optional suffix such as .production
  $                     # nothing after it (not .envrc)
`

// Build and container config files. Run on the file name.
export const CONFIG_FILE_PATTERNS: readonly RegExp[] = [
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

// Any tool's config or rc file, which "Ask Claude" leaves out (S7.2-T19), beyond the named ones
// CONFIG_FILE_PATTERNS knows. Runs on the path.
//   Matches: `vite.config.ts`, `.eslintrc.js`, `.babelrc`
//   Doesn't match: `src/config.ts`, `src/rc-slider.tsx`  (other-files.test.ts)
export const ANY_CONFIG_FILE = verboseRegex`
  (?: ^ | / )                   # the file name starts the path or follows a folder
  (?: [^/]+ \.config \. [^/]+    # name.config.ext
    | \. [^/]*rc (?: \. [^/]+ )? # .namerc, maybe with an extension
  ) $
`

export const SECURITY_PATHS: readonly RegExp[] = [
  // R08: a security keyword starting a path segment (keywordSegment).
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

// A migration or migrations folder (directory).
//   Matches: `/db/migrations/001_init.sql`
//   Doesn't match: `/docs/migrations.md`
export const MIGRATION_PATHS: readonly RegExp[] = [directory(['migrations?'])]

// A GitHub Actions workflow.
//   Matches: `/.github/workflows/ci.yml`  Doesn't match: `/.github/dependabot.yml`
export const CI_PATH = verboseRegex`
  / \.github / workflows /
`

export const INFRASTRUCTURE_PATHS: readonly RegExp[] = [
  // A terraform, k8s, kubernetes or helm folder (directory).
  //   Matches: `/deploy/k8s/deployment.yaml`  Doesn't match: `/src/k8s.ts`
  directory(['terraform', 'k8s', 'kubernetes', 'helm']),
  // Matches: `/docker-compose.prod.yml`  Doesn't match: `/docker-compose.json`
  verboseRegex`
    / docker-compose      # a docker-compose file
    ${OPTIONAL_SUFFIX}    # optional suffix such as .prod
    \. ya?ml $            # ending in .yml or .yaml
  `,
  // Matches: `/infra/prod.tfvars`  Doesn't match: `/notes/main.tf.md`
  verboseRegex`
    \.
    (?: tf | tfvars | tf\.json )   # a Terraform file extension
    $                              # at the end of the path
  `,
  // Matches: `/charts/api/templates/_helpers.tpl`  Doesn't match: `/charts/values.yaml`
  verboseRegex`
    / charts / [^/]+ /                         # a chart folder: charts/<name>/
    (?:
      chart\.yaml                              # the chart file
      |
      values [^/]* \. ya?ml                    # or a values file
      |
      templates / .+ \. (?: ya?ml | tpl | txt )  # or a template
    )
    $
  `,
]

// A requirements file name: `requirements`, an optional suffix, then `.txt` or `.in`. Runs on
//   the file name.
//   Matches: `requirements-dev.txt`  Doesn't match: `requirements.lock`
export const REQUIREMENTS_FILENAME_PATTERN = verboseRegex`
  ^ requirements
  [\w.-]*              # optional suffix, e.g. -dev
  \. (?: txt | in ) $
`
