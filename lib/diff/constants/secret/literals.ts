import type { SecretFileKind } from "@/types/diff/secret";

// What counts as a hard-coded value after `name =` or `name:`. In code it must be quoted. In config
// files (.env, YAML and similar) and shell scripts it may also be unquoted. A value read from
// somewhere else ($VAR, ${…}, process.env, a function call) never counts.

// RX-084: piece: lookahead for code: the value isn't a template that starts with `${`. A plain `$` is
//   just text in JS.
//   Matches: `"$uperS3cretValue"`  Doesn't match: `${prefix}-abcd` in backticks
//   (rules.R007.generic-secret.test.ts)
const INTERPOLATION = String.raw`(?!["'\x60]?\$\{)`;
// RX-085: piece: lookahead for config files: the value isn't `$VAR` or `${VAR}`, quoted or not.
//   Matches: `abcd1234`  Doesn't match: `"$VAULT_SECRET"`  (rules.R007.unquoted-values.test.ts)
const CONFIG_VARIABLE = String.raw`(?!["'\x60]?\$[{A-Za-z_])`;
// RX-086: piece: lookahead for shell scripts: the value isn't `$VAR`, `${VAR}`, `$(command)` or a
//   command in backticks.
//   Matches: `abcd1234`  Doesn't match: `$(vault read -field=value secret/app)`
//   (rules.R007.unquoted-values.test.ts)
const SHELL_REFERENCE = String.raw`(?!["']?(?:\$[{(A-Za-z_]|\x60))`;
// RX-087: piece: lookahead: the value doesn't start with a word that can't be a secret: a boolean, a
//   type, `process.env`, `await`, `new` and so on. A quoted word still counts.
//   Matches: `"true"`  (rules.R007.camel-case.test.ts)
//   Doesn't match: `true`  (rules.R007.generic-secret.test.ts)
const NON_LITERAL_WORDS = String.raw`(?!(?:process\.env|env\(|true|false|null|undefined|string|number|boolean|await|new|yield|typeof|require|import)\b)`;

// RX-088: piece: quoted text of 4 or more characters. It ends at the same quote, or at the end of the
//   line, because a long line is cut. `\1` is the opening quote: the only group in the built regexes.
//   Matches: `"abcd"`, `"abcdefg` at the end of a line  (rules.R007.long-lines.test.ts)
//   Doesn't match: `"abc"`  (rules.R007.keyword-decisions.test.ts)
const QUOTED_VALUE = String.raw`(["'\x60])[^"'\x60\n]{4,}(?:\1|$)`;
// RX-089: piece: RX-088 without backticks, which run a command in a shell script.
//   Matches: `"hunter2xyz"`  Doesn't match: a command in backticks
//   (rules.R007.keyword-names.test.ts)
const SHELL_QUOTED_VALUE = String.raw`(["'])[^"'\x60\n]{4,}(?:\1|$)`;
// RX-090: piece: names joined by dots, so a setting that is read, not a secret.
//   Matches: `settings.oauth.secret`  Doesn't match: `abcd1234`
//   (rules.R007.unquoted-values.test.ts)
const DOTTED_REFERENCE = String.raw`[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+(?:[\s,;#}]|$)`;
// RX-091: piece: an unquoted value of 4 or more characters that isn't RX-090. Only `,`, `;`, `#`, `}`,
//   `//` or the end of the line may follow it.
//   Matches: `hunter2xyz`  Doesn't match: `hunter2xyz db`  (rules.R007.keyword-decisions.test.ts)
const BARE_VALUE = String.raw`(?!${DOTTED_REFERENCE})[^\s"'\x60,;(){}]{4,}(?=\s*(?:$|[,;#}]|\/\/))`;
// RX-092: piece: lookahead: no single `|` after the value, which would make it a union of TypeScript
//   literal types. Code only: in a shell script `|` is a pipe. `||` is fine.
//   Matches: `"hashed";`  Doesn't match: `"plain" | "hashed";`
//   (rules.R007.keyword-decisions.test.ts)
const NOT_UNION = String.raw`(?!\s*\|(?!\|))`;

// Per file kind: what a hard-coded value looks like, and which references to other values to skip.
const ASSIGNED_LITERAL: Record<SecretFileKind, { value: string; reference: string }> = {
  code: { value: QUOTED_VALUE, reference: INTERPOLATION },
  config: { value: `${QUOTED_VALUE}|${BARE_VALUE}`, reference: CONFIG_VARIABLE },
  shell: { value: `${SHELL_QUOTED_VALUE}|${BARE_VALUE}`, reference: SHELL_REFERENCE },
};
export const SECRET_FILE_KINDS = Object.keys(ASSIGNED_LITERAL) as SecretFileKind[];

// RX-093: piece: a hard-coded value for one file kind: its reference lookahead (RX-084, RX-085 or
//   RX-086), RX-087, its value (RX-088, RX-089 or RX-091) and, in code, RX-092.
//   Matches: `"hunter2xyz"` in code, `hunter2xyz` in `.env`
//   Doesn't match: `hunter2xyz` in code  (rules.R007.keyword-names.test.ts)
export const literalAfter = (fileKind: SecretFileKind): string => {
  const { value, reference } = ASSIGNED_LITERAL[fileKind];
  const notUnion = fileKind === "code" ? NOT_UNION : "";
  return `${reference}${NON_LITERAL_WORDS}(?:${value})${notUnion}`;
};
