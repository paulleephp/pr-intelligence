import type { KeywordScanType, SecretFileKind, SecretScan } from "@/types/diff/secret";
import {
  API_KEY_PATTERNS,
  PASSWORD_PATTERNS,
  PRIVATE_KEY_PATTERNS,
  SSH_PATTERNS,
} from "./patterns";

const valueRule = (name: string, regex: RegExp): SecretScan => ({ name, kind: "value", regex });

const TYPE_ANNOTATION = String.raw`(?:\??\s*:\s*[\w.$<>[\]]+)?`;
const ASSIGNMENT = String.raw`["']?\]?\s*(?:${TYPE_ANNOTATION}\s*(?:\?\?|\|\||&&)?=(?!=)|:=?)\s*`;
const NOT_UNION = String.raw`(?!\s*\|(?!\|))`;
const SECRET_NAME = String.raw`(?<!\btype\s+)\b(?:[\w.]*[_.])?secret(?:[_.][\w.]*)?${ASSIGNMENT}`;
const NON_LITERAL_WORDS = String.raw`(?!(?:process\.env|env\(|true|false|null|undefined|string|number|boolean|await|new|yield|typeof|require|import)\b)`;
const INTERPOLATION = String.raw`(?!["'\x60]?\$\{)`;
const CONFIG_VARIABLE = String.raw`(?!["'\x60]?\$[{A-Za-z_])`;
const SHELL_REFERENCE = String.raw`(?!["']?(?:\$[{(A-Za-z_]|\x60))`;
export const SECRET_SCAN_LINE_LIMIT = 300;

export const SECRET_MESSAGES: Readonly<Record<string, string>> = {
  JWT: "JWT found: check whether it's a secret. Public keys, such as a Supabase anon key, are fine.",
};

const QUOTED_VALUE = String.raw`(["'\x60])[^"'\x60\n]{4,}(?:\1|$)`;
const SHELL_QUOTED_VALUE = String.raw`(["'])[^"'\x60\n]{4,}(?:\1|$)`;
const DOTTED_REFERENCE = String.raw`[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+(?:[\s,;#}]|$)`;
const BARE_VALUE = String.raw`(?!${DOTTED_REFERENCE})[^\s"'\x60,;(){}]{4,}(?=\s*(?:$|[,;#}]|\/\/))`;

const ASSIGNED_LITERAL: Record<SecretFileKind, { value: string; reference: string }> = {
  code: { value: QUOTED_VALUE, reference: INTERPOLATION },
  config: { value: `${QUOTED_VALUE}|${BARE_VALUE}`, reference: CONFIG_VARIABLE },
  shell: { value: `${SHELL_QUOTED_VALUE}|${BARE_VALUE}`, reference: SHELL_REFERENCE },
};
const SECRET_FILE_KINDS = Object.keys(ASSIGNED_LITERAL) as SecretFileKind[];

const literalAfter = (fileKind: SecretFileKind): string => {
  const { value, reference } = ASSIGNED_LITERAL[fileKind];
  const notUnion = fileKind === "code" ? NOT_UNION : "";
  return `${reference}${NON_LITERAL_WORDS}(?:${value})${notUnion}`;
};

const genericRule = (fileKind: SecretFileKind): SecretScan => ({
  name: "GENERIC_SECRET",
  kind: "name",
  fileKind,
  regex: new RegExp(`${SECRET_NAME}${literalAfter(fileKind)}`, "i"),
});

const REST_OF_NAME = String.raw`[\w.]*`;
const NOT_PUBLIC_KEY = String.raw`(?!["'\x60]?(?:ssh-rsa|ssh-ed25519|ecdsa-sha2-))`;

const assignedNameRules = (
  name: string,
  core: string,
  afterCore = `${REST_OF_NAME}${ASSIGNMENT}`,
): SecretScan[] =>
  SECRET_FILE_KINDS.map((fileKind) => ({
    name,
    kind: "name",
    fileKind,
    regex: new RegExp(
      String.raw`(?<!\btype\s+)(?<![\w.])[\w.]*(?:${core})${afterCore}${literalAfter(fileKind)}`,
      "i",
    ),
  }));

const escapeKeyword = (keyword: string): string => keyword.replaceAll(".", String.raw`\.`);

const keywordRules = (keywords: readonly string[]): SecretScan[] =>
  keywords.flatMap((keyword) => assignedNameRules(keyword, escapeKeyword(keyword)));

// An SSH keyword must end the name: SSH_KEY_PATH and SSH_KEYGEN_ARGS don't hold a key. A private key
// may not: PRIVATE_KEY_BASE64 does hold one. A public key isn't a secret, so its value is skipped.
const sshKeywordRules = (keywords: readonly string[]): SecretScan[] =>
  keywords.flatMap((keyword) => {
    const restOfName = PRIVATE_KEY_PATTERNS.includes(keyword) ? REST_OF_NAME : "";
    return assignedNameRules(
      keyword,
      escapeKeyword(keyword),
      `${restOfName}${ASSIGNMENT}${NOT_PUBLIC_KEY}`,
    );
  });

export const CONFIG_FILE_PATTERNS: readonly RegExp[] = [
  /^\.env(?:\.[\w-]+)?$/,
  /^dockerfile(?:\.(?!(?:[cm]?[jt]sx?|py|rb|go|java|kt|rs|php|cs|swift)$)[\w-]+)?$/,
  /\.(?:env|ya?ml|ini|toml|conf|cfg|tfvars)$/,
];

export const SHELL_FILE_PATTERNS: readonly RegExp[] = [/^\.envrc$/, /\.(?:sh|bash|zsh)$/];

export const SECRET_VALUE_RULES: readonly SecretScan[] = [
  valueRule("PRIVATE_KEY", /-----BEGIN [A-Z ]*PRIVATE KEY-----/),
  valueRule("AWS_ACCESS_KEY", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/),
  valueRule("GITHUB_TOKEN", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/),
  valueRule("SLACK_TOKEN", /\bxox[abposr]-[A-Za-z0-9-]{10,}/),
  valueRule("STRIPE_SECRET", /\b[sr]k_live_[A-Za-z0-9]{16,}/),
  valueRule("JWT", /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}/),
];

export const SECRET_NAME_RULES: readonly SecretScan[] = [
  ...assignedNameRules("GITHUB_TOKEN", String.raw`github[_.]token|gh[_.]token`),
  ...assignedNameRules("AWS_SECRET", String.raw`aws[_.]secret`),
  ...assignedNameRules("AWS_ACCESS_KEY", String.raw`aws[_.]access[_.]key`),
  ...assignedNameRules("ENCRYPTION_KEY", String.raw`encryption[_.]key`),
  ...assignedNameRules("OAUTH_TOKEN", String.raw`oauth[_.]token`),
  ...assignedNameRules("STRIPE_SECRET", String.raw`stripe[_.](?:secret|api[_.]key)`),
  ...assignedNameRules("SLACK_TOKEN", String.raw`slack[_.](?:\w+[_.])?token`),
  ...assignedNameRules("JWT_SECRET", String.raw`jwt[_.]secret`),
  ...SECRET_FILE_KINDS.map(genericRule),
];

export const KEYWORD_RULES: Record<KeywordScanType, readonly SecretScan[]> = {
  ssh: sshKeywordRules(SSH_PATTERNS),
  password: keywordRules(PASSWORD_PATTERNS),
  apiKey: keywordRules(API_KEY_PATTERNS),
};

export const YAML_FILE = /\.ya?ml$/i;

// `/* …`, `{/* …` in JSX, or ` * …` inside a JSDoc block.
export const BLOCK_COMMENT_LINE = /^\s*(?:\{?\/\*|\*)/;

export const CAMEL_CASE_BOUNDARY = /[a-z0-9](?=[A-Z])/g;
const QUOTED_KEY = String.raw`(["'\x60])[^"'\x60\n]*\1(?=\]?\s*(?::|=(?!=)))`;
const QUOTED_TEXT = String.raw`(["'\x60]).*?(?:\2|$)`;
const UNQUOTED_VALUE = String.raw`[=:]\s*[^\s"'\x60{[]\S*`;
const WORD_BOUNDARY = CAMEL_CASE_BOUNDARY.source;
const CODE_SEGMENTS = new RegExp(`${QUOTED_KEY}|${QUOTED_TEXT}|${WORD_BOUNDARY}`, "g");
const CONFIG_SEGMENTS = new RegExp(
  `${QUOTED_KEY}|${QUOTED_TEXT}|${UNQUOTED_VALUE}|${WORD_BOUNDARY}`,
  "g",
);
export const CAMEL_CASE_SEGMENTS: Record<SecretFileKind, RegExp> = {
  code: CODE_SEGMENTS,
  config: CONFIG_SEGMENTS,
  shell: CONFIG_SEGMENTS,
};

export const LOW_RISK_LINE = /(?<![a-z])(?:todo|fixme|example|demo|mock|test)(?![a-z])/i;
