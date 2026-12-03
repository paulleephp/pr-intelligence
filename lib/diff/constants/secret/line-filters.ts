// Every check reads only the start of a line, so a very long line can't make the regexes slow. A secret
// that starts after this many characters isn't found (rules.R007.long-lines.test.ts).
export const SECRET_SCAN_LINE_LIMIT = 300;

// RX-082: a JS/TS line that starts with a block comment: `/*`, `{/*` in JSX, or the `*` of a JSDoc line.
//   Matches: `{/* password = "hunter2xyz" */}`
//   Doesn't match: `{ password: "hunter2xyz" }`  (rules.R007.comments.test.ts)
export const BLOCK_COMMENT_LINE = /^\s*(?:\{?\/\*|\*)/;

// RX-083: a placeholder word with no letter on either side. The name rules skip the line; the value
//   rules don't.
//   Matches: `api_key = "example"`, `mock_api_key = "abc123"`
//   Doesn't match: `attestation_api_key = "abc123def456"`  (rules.R007.skips.test.ts)
export const LOW_RISK_LINE = /(?<![a-z])(?:todo|fixme|example|demo|mock|test)(?![a-z])/i;
