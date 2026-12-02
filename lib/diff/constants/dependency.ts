// RX-029: piece: an optional range prefix (`^`, `~`, `>`, `<`, `=`), then a version of at least
//   `major.minor`.
//   Matches: `^3.22.0`, `1.0`  Doesn't match: `next build`  (rules.R005.test.ts)
const VERSION_SPEC = String.raw`[\^~><=]*\d+\.\d+[\w.+-]*`;
// RX-030: piece: a pip version operator.
//   Matches: `==`, `>=`  (rules.R005.test.ts), `~=` (no test)  Doesn't match: `=` (no test)
const PIP_OPERATOR = "(?:==|>=|<=|~=|!=|<|>)";

export const DEPENDENCY_LINE_PATTERNS: readonly RegExp[] = [
  // RX-031: built: a package.json dependency line, `"name": "<RX-029>"`, with an optional scope
  //   and trailing comma; captures the name.
  //   Matches: `"@types/node": "~20.1.0",`  Doesn't match: `"build": "next build",`
  //   (rules.R005.test.ts)
  new RegExp(String.raw`^\s*"((?:@[\w.-]+\/)?[\w.-]+)"\s*:\s*"${VERSION_SPEC}"\s*,?\s*$`),
  // RX-032: built: a requirements.txt line: name, optional `[extras]`, one or more RX-030
  //   constraints, optional `;` marker and `#` comment; captures the name.
  //   Matches: `uvicorn[standard]>=0.23.0`  Doesn't match: `-r base.txt` (no test)
  //   (rules.R005.test.ts)
  new RegExp(
    String.raw`^\s*([a-z0-9][\w.-]*)(?:\[[\w,-]+\])?\s*${PIP_OPERATOR}\s*\d[\w.*]*(?:\s*,\s*${PIP_OPERATOR}\s*\d[\w.*]*)*\s*(?:;.*)?(?:#.*)?$`,
    "i",
  ),
  // RX-033: a go.mod requirement, `[require] <module path> vX.Y.Z`; captures the module path.
  //   Matches: `require github.com/pkg/errors v0.9.1`  Doesn't match: `go 1.21` (no test)
  //   (rules.R005.test.ts)
  /^\s*(?:require\s+)?([\w.-]+\.[a-z]{2,}\/[\w./-]+)\s+v\d+\.\d+\.\d+/,
  // RX-034: built: a Cargo.toml dependency, `name = "<RX-029>"` or `name = { … version = …`;
  //   captures the name.
  //   Matches: `serde = { version = "1.0", features = ["derive"] }`
  //   Doesn't match: `edition = "2021"` (no test)  (rules.R005.test.ts)
  new RegExp(String.raw`^\s*([\w-]+)\s*=\s*(?:"${VERSION_SPEC}"|\{[^}]*\bversion\s*=)`),
  // RX-035: a Gemfile `gem 'name'` line; captures the name.
  //   Matches: `gem 'rails', '~> 7.1'`  Doesn't match: `source 'https://rubygems.org'` (no test)
  //   (rules.R005.test.ts)
  /^\s*gem\s+['"]([\w-]+)['"]/,
  // RX-036: a Gradle dependency, `implementation 'group:artifact:version'` and similar
  //   configurations; captures `group:artifact`.
  //   Matches: `implementation 'com.google.guava:guava:32.1.0-jre'`
  //   Doesn't match: `id 'java'` (no test)  (rules.R005.test.ts)
  /^\s*(?:implementation|api|compileOnly|runtimeOnly|testImplementation)\s*\(?\s*['"]([\w.-]+:[\w.-]+):[\w.$-]+['"]/,
];

export const IGNORED_DEPENDENCY_KEYS: readonly string[] = ["version", "node", "npm"];

export const DEPENDENCY_MANIFEST_FILENAMES: readonly string[] = [
  "package.json",
  "go.mod",
  "cargo.toml",
  "gemfile",
  "build.gradle",
  "build.gradle.kts",
  "pyproject.toml",
  "pipfile",
];

// RX-037: a requirements file name: `requirements`, optional suffix, `.txt` or `.in`.
//   Matches: `requirements-dev.txt` (no test)  Doesn't match: `requirements.lock` (no test)
//   See KNOWN-LIMITATIONS: files in a `requirements/` folder aren't detected.
export const REQUIREMENTS_FILENAME_PATTERN = /^requirements[\w.-]*\.(?:txt|in)$/;
