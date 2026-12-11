import { OPTIONAL_SUFFIX } from '../common'
import { verboseRegex } from '../verbose'

// The two lists decide a file's kind: config, shell or (everything else) code. They run on the file
// name alone, in lower case. Shell is checked first.

export const CONFIG_FILE_PATTERNS: readonly RegExp[] = [
  // RX-077: a `.env` file, optionally with a suffix.
  //   Matches: `.env.production`  Doesn't match: `.envrc`, which is a shell file
  //   (rules.R007.unquoted-values.test.ts)
  verboseRegex`
    ^ \.env              # .env at the start of the name
    ${OPTIONAL_SUFFIX}   # optional suffix such as .production
    $                    # nothing after it (not .envrc)
  `,
  // RX-078: a Dockerfile, optionally with a suffix that isn't a source-code extension.
  //   Matches: `dockerfile.prod`  Doesn't match: `dockerfile.ts`
  //   (rules.R007.unquoted-values.test.ts)
  verboseRegex`
    ^ dockerfile
    (?:                 # optional suffix:
      \.
      (?!               #   not a source-code extension
        (?: [cm]?[jt]sx? | py | rb | go | java | kt | rs | php | cs | swift ) $
      )
      [\w-]+
    )?
    $
  `,
  // RX-079: a config file extension.
  //   Matches: `app.yml`, `prod.tfvars`  Doesn't match: `app.json`
  //   (rules.R007.unquoted-values.test.ts)
  verboseRegex`
    \. (?: env | ya?ml | ini | toml | conf | cfg | tfvars ) $
  `,
]

export const SHELL_FILE_PATTERNS: readonly RegExp[] = [
  /^\.envrc$/,
  // RX-080: a shell script extension.
  //   Matches: `deploy.sh`  Doesn't match: `envrc.ts`  (rules.R007.unquoted-values.test.ts)
  verboseRegex`\. (?: sh | bash | zsh ) $`,
]

// RX-081: a YAML file. Its camelCase names aren't split.
//   Matches: `config/app.yml`  (rules.R007.camel-case.test.ts)
//   Doesn't match: `src/yml.ts`  (rules.R007.unquoted-values.test.ts)
export const YAML_FILE = /\.ya?ml$/i
