import type { SecretFileKind } from "@/types/diff/secret";

// splitCamelCase() writes `clientSecret` as `client_Secret`, so the name rules only need to know
// snake_case. CAMEL_CASE_SEGMENTS finds the parts of a line it looks at, in this order: a quoted key
// (split), any other quoted text (left alone), an unquoted value in config and shell files (left
// alone), and a word boundary in the rest of the line (split).

// RX-071: a lower-case letter or digit right before a capital. Also a piece of RX-075 and RX-076.
//   Matches: the `t` before `S` in `clientSecret`  Doesn't match: `SSOConfig`  (rules.R007.camel-case.test.ts)
export const CAMEL_CASE_BOUNDARY = /[a-z0-9](?=[A-Z])/g;
// RX-072: piece: a quoted string followed by `:` or `=` (not `==`), with an optional `]` in between.
//   Captures the quote, which tells splitCamelCase() that it's a key.
//   Matches: `"stripeSecretKey"` in `headers["stripeSecretKey"] = …`
//   Doesn't match: `"abC"` in `const clientSecret = "abC";`  (rules.R007.camel-case.test.ts)
const QUOTED_KEY = String.raw`(["'\x60])[^"'\x60\n]*\1(?=\]?\s*(?::|=(?!=)))`;
// RX-073: piece: any other quoted text, up to the same quote or the end of the line. Captures the
//   quote as group 2, because RX-072 has group 1.
//   Matches: `"abC"` in `const clientSecret = "abC";`
//   Doesn't match: `clientSecret`  (rules.R007.camel-case.test.ts)
const QUOTED_TEXT = String.raw`(["'\x60]).*?(?:\2|$)`;
// RX-074: piece: `=` or `:` and the unquoted value after it, up to the next space. Not a value that
//   starts with a quote, `{` or `[`.
//   Matches: `=myTestPw9` in `DB_PASSWORD=myTestPw9`  (rules.R007.camel-case.test.ts)
//   Doesn't match: `: "abC"` in `clientSecret: "abC"` (no test)
const UNQUOTED_VALUE = String.raw`[=:]\s*[^\s"'\x60{[]\S*`;
const WORD_BOUNDARY = CAMEL_CASE_BOUNDARY.source;
// RX-075: built: the parts of a line of code: RX-072, RX-073 or RX-071.
//   Matches: the `t` before `S`, and `"abC"`, in `const clientSecret = "abC";`
//   Doesn't match: `const SSOConfig = 1;`  (rules.R007.camel-case.test.ts)
const CODE_SEGMENTS = new RegExp(`${QUOTED_KEY}|${QUOTED_TEXT}|${WORD_BOUNDARY}`, "g");
// RX-076: built: the parts of a config or shell line: RX-072, RX-073, RX-074 or RX-071.
//   Matches: the `t` before `S`, and `=abcd1234efgh5678`, in `clientSecret=abcd1234efgh5678`
//   (rules.R007.camel-case.test.ts)  Doesn't match: `SSO` (no test)
const CONFIG_SEGMENTS = new RegExp(
  `${QUOTED_KEY}|${QUOTED_TEXT}|${UNQUOTED_VALUE}|${WORD_BOUNDARY}`,
  "g",
);
export const CAMEL_CASE_SEGMENTS: Record<SecretFileKind, RegExp> = {
  code: CODE_SEGMENTS,
  config: CONFIG_SEGMENTS,
  shell: CONFIG_SEGMENTS,
};
