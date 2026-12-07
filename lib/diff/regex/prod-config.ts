import { verboseRegex } from "./verbose";

// commonly used patterns
const quote = String.raw`["'\`]?`

// RX-002 NODE_ENV set to prod or production
// Matches: `NODE_ENV=production`  
// Doesn't match: `if (env.NODE_ENV == "production") {}` (rules.R009.test.ts)
// /\bNODE_ENV(?:\s*(?::|=(?!=))\s*|\s+)["'`]?prod(?:uction)?\b/i,
const nodeEnvRegex = verboseRegex('i')`
  \b                     # Word boundary
  NODE_ENV               # node env
  (?:                    # separator group
    \s* (?: : | =(?!=) ) \s*  # Colon or single '=' (not '==') with optional spaces
    |                    # OR
    \s+                  # at least 1 space (e.g. "NODE_ENV prod")
  )           
  ${quote}               # optional quote
  prod(?:uction)?        # prod or production
  \b                     # Word boundary
`;

// RX-003: a `production:` or `prod:` key at the start of a line (YAML, JSON), not `::`.
//   Matches: `production:`  (rules.R009.test.ts)  Doesn't match: `prod::start` (no test)
//   /^\s*["']?(?:production|prod)["']?\s*:(?!:)/i,
const prodKeyRegex = verboseRegex('i')`
  ^                    # Start of line/string
  \s*                  # Optional leading whitespace
  ${quote}             # Optional opening quote
  (?:production|prod)  # Match "production" or "prod"
  ${quote}             # Optional closing quote
  \s*                  # Optional space before colon
  :(?!:)               # Single colon (not "::")
`;

// RX-004: an upper-case PROD_ or PRODUCTION_ name assigned with `=` (not `==`) or `:`.
  //   Matches: `PROD_DATABASE_URL=postgres://db`  (rules.R009.test.ts)
  //   Doesn't match: `if (PROD_MODE == x)` (no test)
  // /\b(?:PROD|PRODUCTION)_[A-Z0-9_]+\s*(?::|=(?!=))/,
const upperCaseProdPrefixRegex = verboseRegex`
  \b
  (?:
    PROD|PRODUCTION   # Uppercase prod or production 
  )
  _                   # followed by underscore
  [A-Z0-9_]+          # at least one alphaNumeric char or _
  \s*
  (?:
    : | = (?!=)        # Colon or single = not ==
  )
`

// RX-005: a `--prod` or `--production` command-line flag.
  //   Matches: `npm run build -- --prod`  (rules.R009.test.ts)
  //   Doesn't match: `--products` (no test)
  //   /(?:^|\s)--prod(?:uction)?\b/,
const cliFlag = verboseRegex`
  (?:
    ^|\s            # start of string or empty space
  )
  --prod(?:uction)? # --prod or --production
  \b                # word boundary
`

export const PROD_CONFIG_CHANGE_PATTERNS: readonly RegExp[] = [
  nodeEnvRegex,
  prodKeyRegex,
  upperCaseProdPrefixRegex,
  cliFlag
];
