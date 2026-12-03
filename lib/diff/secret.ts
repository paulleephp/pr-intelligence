import type { DiffHunks } from "@/types/diff/hunk";
import type { Pattern } from "@/types/diff/pattern";
import type {
  DetectRiskyPatternsArg,
  GetHandlerFn,
  GetSecretReportArg,
  SecretFileKind,
  SecretLineContext,
  SecretScanType,
} from "@/types/diff/secret";
import type { SecretAnalysis } from "@/types/pr/metadata";
import { JS_TS_FILE_PATTERN } from "./constants/file";
import {
  CONFIG_FILE_PATTERNS,
  SHELL_FILE_PATTERNS,
  YAML_FILE,
} from "./constants/secret/file-kinds";
import {
  BLOCK_COMMENT_LINE,
  LOW_RISK_LINE,
  SECRET_SCAN_LINE_LIMIT,
} from "./constants/secret/line-filters";
import { KEYWORD_RULES, SECRET_NAME_RULES, SECRET_VALUE_RULES } from "./constants/secret/rules";
import { withLine } from "./util/finding-id";
import {
  getApiKeyFoundData,
  getPasswordFoundData,
  getSecretFoundData,
  getSSHFoundData,
} from "./util/format-data";
import { splitCamelCase } from "./util/split-camel-case";
import { stripTrailingComment } from "./util/strip-comment";
import { isTestPath } from "./util/test-path";

const dataFnMap: Record<SecretScanType, GetHandlerFn> = {
  secret: getSecretFoundData,
  ssh: getSSHFoundData,
  password: getPasswordFoundData,
  apiKey: getApiKeyFoundData,
};

const SECRET_SCAN_ORDER: readonly SecretScanType[] = ["secret", "apiKey", "password", "ssh"];

export const getSecretsReport = ({ hunks, filename }: GetSecretReportArg): SecretAnalysis => {
  const claimedLines = new Set<number>();
  const skipScan = isTestPath(filename);
  const results = {} as Record<SecretScanType, Pattern | null>;
  for (const type of SECRET_SCAN_ORDER) {
    results[type] = skipScan ? null : detectRiskyPatterns({ hunks, filename, type, claimedLines });
  }
  return { filename, ...results };
};

export const detectSecrets = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: "secret" });

export const detectAPIKeys = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: "apiKey" });

export const detectPasswords = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: "password" });

export const detectSSHKeys = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: "ssh" });

const findNameMatch = ({ code, type, fileKind }: SecretLineContext): string | null => {
  const scans = type === "secret" ? SECRET_NAME_RULES : KEYWORD_RULES[type];
  const rules = scans.filter((scan) => !scan.fileKind || scan.fileKind === fileKind);
  return rules.find((scan) => scan.regex.test(code))?.name ?? null;
};

const findValueMatch = ({ code, type }: SecretLineContext): string | null =>
  type === "secret"
    ? (SECRET_VALUE_RULES.find((scan) => scan.regex.test(code))?.name ?? null)
    : null;

const findMatch = (context: SecretLineContext): string | null => {
  const valueMatch = findValueMatch(context);
  if (valueMatch) {
    return valueMatch;
  }
  const { code, fileKind, isYaml } = context;
  // YAML camelCase keys mostly point to a secret (secretName: tls-cert) rather than hold one.
  const nameLine = isYaml ? code : splitCamelCase(code, fileKind);
  return LOW_RISK_LINE.test(nameLine) ? null : findNameMatch({ ...context, code: nameLine });
};

const getSecretFileKind = (filename: string): SecretFileKind => {
  const basename = (filename.split("/").pop() ?? filename).toLowerCase();
  const matches = (patterns: readonly RegExp[]) =>
    patterns.some((pattern) => pattern.test(basename));
  if (matches(SHELL_FILE_PATTERNS)) return "shell";
  return matches(CONFIG_FILE_PATTERNS) ? "config" : "code";
};

// Secrets in comments are skipped on purpose. Only JS/TS has block comments here: in Markdown, a line
// that starts with * is a bullet.
const removeComments = (line: string, filename: string, fileKind: SecretFileKind): string =>
  JS_TS_FILE_PATTERN.test(filename) && BLOCK_COMMENT_LINE.test(line)
    ? ""
    : stripTrailingComment(line, fileKind).trim();

const detectRiskyPatterns = ({
  hunks,
  filename,
  type,
  claimedLines = new Set<number>(),
}: DetectRiskyPatternsArg): Pattern | null => {
  const formatFn = dataFnMap[type];
  const fileKind = getSecretFileKind(filename);
  const isYaml = YAML_FILE.test(filename);

  for (const [index, line] of hunks.added.entries()) {
    if (claimedLines.has(index)) {
      continue;
    }
    const code = removeComments(line.slice(0, SECRET_SCAN_LINE_LIMIT), filename, fileKind);
    const match = code ? findMatch({ code, type, fileKind, isYaml }) : null;
    if (match) {
      claimedLines.add(index);
      return withLine(formatFn({ filename, pattern: match }), hunks.addedLineNumbers?.[index]);
    }
  }

  return null;
};
