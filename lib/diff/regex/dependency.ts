import { QUOTE } from './common'
import { verboseRegex } from './verbose'

// R005: dependency lines in package manifests, and requirements file names.

// RX-029: an optional range prefix (`^`, `~`, `>`, `<`, `=`), then a version of at least
//   `major.minor`. Shared by the package.json and Cargo.toml patterns.
//   Matches: `^3.22.0`, `1.0`  Doesn't match: `next build`  (rules.R005.test.ts)
const VERSION_SPEC = verboseRegex`
  [\^~><=]*     # optional range prefix: ^ ~ > < =
  \d+ \. \d+    # major.minor
  [\w.+-]*      # then the rest: .patch, -beta.1, +build
`

// RX-030: a pip version operator. Used twice in the requirements.txt pattern.
//   Matches: `==`, `>=`  (rules.R005.test.ts), `~=` (no test)  Doesn't match: `=` (no test)
const PIP_OPERATOR = verboseRegex`
  (?: == | >= | <= | ~= | != | < | > )
`

// RX-031: a package.json dependency line, `"name": "<version>"`, with an optional scope and
//   trailing comma; captures the name.
//   Matches: `"@types/node": "~20.1.0",`  Doesn't match: `"build": "next build",`
//   (rules.R005.test.ts)
const PACKAGE_JSON_LINE = verboseRegex`
  ^ \s*
  "
  (                       # the name, captured:
    (?: @[\w.-]+ / )?     #   optional @scope/
    [\w.-]+               #   package name
  )
  "
  \s* : \s*
  " ${VERSION_SPEC} "     # a version, not a script like "next build"
  \s* ,? \s* $            # optional trailing comma
`

// RX-032: a requirements.txt line: name, optional `[extras]`, one or more version
//   constraints, optional `;` marker and `#` comment; captures the name.
//   Matches: `uvicorn[standard]>=0.23.0`  Doesn't match: `-r base.txt` (no test)
//   (rules.R005.test.ts)
const REQUIREMENTS_LINE = verboseRegex('i')`
  ^ \s*
  ( [a-z0-9] [\w.-]* )                                # the name, captured
  (?: \[ [\w,-]+ \] )?                                # optional [extras]
  \s* ${PIP_OPERATOR} \s* \d [\w.*]*                  # a constraint, e.g. >=0.23.0
  (?: \s* , \s* ${PIP_OPERATOR} \s* \d [\w.*]* )*     # more constraints after commas
  \s*
  (?: ; .* )?                                         # optional marker: ; python_version < "3.11"
  (?: \# .* )?                                        # optional comment
  $
`

// RX-033: a go.mod requirement, `[require] <module path> vX.Y.Z`; captures the module path.
//   Matches: `require github.com/pkg/errors v0.9.1`  Doesn't match: `go 1.21` (no test)
//   (rules.R005.test.ts)
const GO_MOD_LINE = verboseRegex`
  ^ \s*
  (?: require \s+ )?           # optional require keyword
  (                            # the module path, captured:
    [\w.-]+ \. [a-z]{2,}       #   a domain, e.g. github.com
    / [\w./-]+                 #   then its path
  )
  \s+
  v \d+ \. \d+ \. \d+          # version vX.Y.Z
`

// RX-034: a Cargo.toml dependency, `name = "<version>"` or `name = { … version = …`;
//   captures the name.
//   Matches: `serde = { version = "1.0", features = ["derive"] }`
//   Doesn't match: `edition = "2021"` (no test)  (rules.R005.test.ts)
const CARGO_TOML_LINE = verboseRegex`
  ^ \s*
  ( [\w-]+ )                         # the name, captured
  \s* = \s*
  (?:
    " ${VERSION_SPEC} "              # name = "1.0"
    | \{ [^}]* \b version \s* =      # or name = { …, version = …
  )
`

// RX-035: a Gemfile `gem 'name'` line; captures the name.
//   Matches: `gem 'rails', '~> 7.1'`  Doesn't match: `source 'https://rubygems.org'` (no test)
//   (rules.R005.test.ts)
const GEMFILE_LINE = verboseRegex`
  ^ \s* gem \s+
  ${QUOTE} ( [\w-]+ ) ${QUOTE}   # the name in quotes, captured
`

// RX-036: a Gradle dependency, `implementation 'group:artifact:version'` and similar
//   configurations; captures `group:artifact`.
//   Matches: `implementation 'com.google.guava:guava:32.1.0-jre'`
//   Doesn't match: `id 'java'` (no test)  (rules.R005.test.ts)
const GRADLE_LINE = verboseRegex`
  ^ \s*
  (?:                          # the configuration:
    implementation | api | compileOnly | runtimeOnly | testImplementation
  )
  \s* \(? \s*                  # optional parenthesis (Kotlin DSL)
  ${QUOTE}
  ( [\w.-]+ : [\w.-]+ )        # group:artifact, captured
  : [\w.$-]+                   # :version
  ${QUOTE}
`

export const DEPENDENCY_LINE_PATTERNS: readonly RegExp[] = [
  PACKAGE_JSON_LINE,
  REQUIREMENTS_LINE,
  GO_MOD_LINE,
  CARGO_TOML_LINE,
  GEMFILE_LINE,
  GRADLE_LINE,
]

// RX-037: a requirements file name: `requirements`, optional suffix, `.txt` or `.in`.
//   Matches: `requirements-dev.txt` (no test)  Doesn't match: `requirements.lock` (no test)
//   See KNOWN-LIMITATIONS: files in a `requirements/` folder aren't detected.
export const REQUIREMENTS_FILENAME_PATTERN = verboseRegex`
  ^ requirements
  [\w.-]*              # optional suffix, e.g. -dev
  \. (?: txt | in ) $
`
