// RX-040: piece: lookahead; a path keyword ends at `/`, `.`, `_`, `-`, a digit, the end of the
//   path, or a capital after a lowercase letter (camelCase).
//   Matches after: `Auth` in `AuthProvider.tsx`, `oauth` in `oauth2/`
//   Doesn't match after: `auth` in `author.ts`  (rules.R001.test.ts)
const KEYWORD_END = String.raw`(?=[/._\-0-9]|$|(?<=[a-z])[A-Z])`;

const anyCase = (names: string): string =>
  // RX-041: each lowercase letter, which becomes `[aA]` so the keyword matches in any case.
  //   Matches: `a`  Doesn't match: `|`, `-`  (no test)
  names.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);

const keywordSegment = (names: string): RegExp =>
  // RX-042: built: `/`, then one of the names in any case (RX-041), then RX-040.
  //   Matches: `/Login` in `/src/components/LoginForm.tsx`
  //   Doesn't match: `/author.ts`  (rules.R001.test.ts)
  new RegExp(String.raw`/(?:${anyCase(names)})${KEYWORD_END}`);
// RX-043: built: a folder whose whole name is one of the names (the path is lowercased first).
//   Matches: `/migrations/`  Doesn't match: `/data-migrations/`  (rules.R003.test.ts)
const directory = (names: string): RegExp => new RegExp(String.raw`/(?:${names})/`);

export const AUTH_PATHS: readonly RegExp[] = [
  // RX-044: R001: an auth keyword starting a path segment (RX-042).
  //   Matches: `/src/sessionStore.ts`  Doesn't match: `/src/Sessionless.ts`  (rules.R001.test.ts)
  //   See KNOWN-LIMITATIONS: a keyword mid-name (`useAuth.ts`) or before an acronym is missed.
  keywordSegment(
    "auth|authn|authz|authentication|authorization|oauth|sso|login|logout|sessions?|permissions?|access-control|rbac",
  ),
];

export const CI_PATHS: readonly RegExp[] = [
  /\/\.github\/workflows\//,
  // RX-045: a `.gitlab-ci.yml` or `.gitlab-ci.yaml` file.
  //   Matches: `/.gitlab-ci.yml`  (rules.R006.test.ts)  Doesn't match: `/.gitlab-ci.json` (no test)
  /\/\.gitlab-ci\.ya?ml$/,
  /\/\.circleci\//,
  /\/jenkinsfile$/,
  // RX-046: a Dockerfile, optionally with a suffix such as `.prod`.
  //   Matches: `/dockerfile`  (rules.R006.test.ts)
  //   Doesn't match: `/docs/dockerfile-guide.md` (no test)
  /\/dockerfile(?:\.[\w-]+)?$/,
  // RX-047: a docker-compose file, optionally with a suffix, ending in `.yml` or `.yaml`.
  //   Matches: `/docker-compose.prod.yml`  (rules.R006.test.ts)
  //   Doesn't match: `/docker-compose.json` (no test)
  /\/docker-compose(?:\.[\w-]+)?\.ya?ml$/,
];

export const CONFIG_FILE_PATTERNS: readonly RegExp[] = [
  // RX-048: a `.env` file name, optionally with a suffix such as `.production`.
  //   Matches: `.env.production`  Doesn't match: `.envrc.example.md`  (rules.R009.test.ts)
  /^\.env(?:\.[\w-]+)?$/,
  // RX-049: a `tsconfig.json` file name, optionally with a suffix such as `.build`.
  //   Matches: `tsconfig.build.json`  (rules.R009.test.ts)
  //   Doesn't match: `tsconfig.json.bak` (no test)
  /^tsconfig(?:\.[\w-]+)?\.json$/,
  // RX-050: a `webpack.config` file name with a JS/TS extension.
  //   Matches: `webpack.config.ts`  Doesn't match: `webpack.md`  (rules.R009.test.ts)
  /^webpack\.config\.[cm]?[jt]s$/,
  // RX-051: a `next.config` file name with a JS/TS extension.
  //   Matches: `next.config.mjs`  Doesn't match: `next.config.helper.ts`  (rules.R009.test.ts)
  /^next\.config\.[cm]?[jt]s$/,
  // RX-052: a Dockerfile name, optionally with a suffix such as `.dev`.
  //   Matches: `dockerfile.dev`  Doesn't match: `dockerfile-guide.md`  (no test)
  /^dockerfile(?:\.[\w-]+)?$/,
  /^\.npmrc$/,
];

export const SECURITY_PATHS: readonly RegExp[] = [
  // RX-053: R014: a security keyword starting a path segment (RX-042).
  //   Matches: `/src/EncryptionService.ts`  Doesn't match: `/src/securities/bond.ts`
  //   (rules.R014.test.ts)
  keywordSegment("security|cryptography|crypto|encryption"),
];

export const INFRA_PATHS: readonly RegExp[] = [
  // RX-054: R011: a terraform, k8s, kubernetes or helm folder (RX-043).
  //   Matches: `/deploy/k8s/deployment.yaml`  Doesn't match: `/src/k8s.ts`  (rules.R011.test.ts)
  directory("terraform|k8s|kubernetes|helm"),
  // RX-055: a Terraform file: `.tf`, `.tfvars` or `.tf.json`.
  //   Matches: `/infra/prod.tfvars`  Doesn't match: `/notes/main.tf.md`  (rules.R011.test.ts)
  //   See KNOWN-LIMITATIONS: `*.tfvars.json` isn't matched.
  /\.(?:tf|tfvars|tf\.json)$/,
  // RX-056: a Helm chart file under `charts/<name>/`: `chart.yaml`, `values*.yaml`/`.yml`, or a
  //   yaml, yml, tpl or txt file under `templates/`.
  //   Matches: `/charts/api/templates/_helpers.tpl`  Doesn't match: `/charts/values.yaml`
  //   (rules.R011.test.ts)
  /\/charts\/[^/]+\/(?:chart\.yaml|values[^/]*\.ya?ml|templates\/.+\.(?:ya?ml|tpl|txt))$/,
];

export const TEST_PATHS: readonly RegExp[] = [
  // RX-057: a __tests__, test, tests, e2e, fixture or fixtures folder (RX-043).
  //   Matches: `/src/fixture/keys.ts`  (rules.R010.test.ts)
  //   Doesn't match: `/src/contest/entry.ts` (no test)
  directory("__tests__|tests?|e2e|fixtures?"),
  // RX-058: a `.test.` or `.spec.` file name with an extension.
  //   Matches: `/src/__tests__/billing.test.ts`  (rules.R010.test.ts)
  //   Doesn't match: `/src/testing.ts` (no test)
  /\.(?:test|spec)\.[\w]+$/,
];

export const TEST_FILE_PATTERNS: readonly RegExp[] = [
  // RX-059: a `.test.` or `.spec.` file name (any case).
  //   Matches: `src/auth/login.spec.tsx`
  //   Doesn't match: `src/protest.ts`  (blast-radius.spread.test.ts)
  /\.(?:test|spec)\.[^/]+$/i,
  // RX-060: a __tests__, test, tests or e2e folder at the start of the path or after a `/`.
  //   Matches: `packages/api/test/a.ts`  (blast-radius.test-signal.test.ts)
  //   Doesn't match: `src/contest/entry.ts`  (blast-radius.spread.test.ts)
  /(?:^|\/)(?:__tests__|tests?|e2e)\//i,
];

// RX-061: R003/R004: a migration or migrations folder (RX-043).
//   Matches: `/db/migrations/001_init.sql`
//   Doesn't match: `/docs/migrations.md`  (rules.R003.test.ts)
export const MIGRATION_PATHS: readonly RegExp[] = [directory("migrations?")];
