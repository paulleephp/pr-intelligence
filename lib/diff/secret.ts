import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import type {
  DetectRiskyPatternsArg,
  GetHandlerFn,
  GetSecretReportArg,
  SecretLineContext,
  SecretScanType,
} from '@/lib/types/diff/secret'
import type { SecretAnalysis } from '@/lib/types/pr/metadata'
import { SECRET_SCAN_LINE_LIMIT } from './constants/secret/line-filters'
import { GENERIC_SECRET_RULE } from './constants/secret/rule-builders'
import { KEYWORD_RULES, SECRET_NAME_RULES, SECRET_VALUE_RULES } from './constants/secret/rules'
import { BLOCK_COMMENT_LINE, LOW_RISK_LINE } from './regex/secret/line-filters'
import { findAssignedNames } from './util/assigned-names'
import { addLineNumber } from './util/finding-id'
import {
  getApiKeyFoundData,
  getPasswordFoundData,
  getSecretFoundData,
  getSSHFoundData,
} from './util/format-data'
import { splitCamelCase } from './util/split-camel-case'
import { stripTrailingComment } from './util/strip-comment'

const dataFnMap: Record<SecretScanType, GetHandlerFn> = {
  secret: getSecretFoundData,
  ssh: getSSHFoundData,
  password: getPasswordFoundData,
  apiKey: getApiKeyFoundData,
}

const SECRET_SCAN_ORDER: readonly SecretScanType[] = ['secret', 'apiKey', 'password', 'ssh']

/**
 * R03's finding for a file: a known token format only (the value rules), in any file (S8-C12,
 * the user, 2026-12-29). The secret-sounding-name checks gave most of R03's false alarms, so
 * they serve only "Ask Claude"'s scan (hasAnySecret). The name-check fields stay null.
 */
export const getSecretsReport = ({ hunks, filename }: GetSecretReportArg): SecretAnalysis => ({
  filename,
  secret: detectSecrets(hunks, filename),
  apiKey: null,
  password: null,
  ssh: null,
})

/** The token formats on the added lines, outside comments: R03's check. */
export const detectSecrets = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: 'secret', valuesOnly: true })

/**
 * The first match of every check, the secret-sounding names included, as R03 found secrets before
 * S8-C12. Not an R03 finding: "Ask Claude" holds back what it matches (hasAnySecret), and the
 * r007 eval lists it (scripts/ai-eval/r007). With `withComments`, comment lines count too.
 */
export const findFirstTokenOrNameSecret = (
  hunks: DiffHunks,
  filename: string,
  withComments = false,
): Pattern | null => {
  for (const type of SECRET_SCAN_ORDER) {
    const found = detectRiskyPatterns({ hunks, filename, type, withComments })
    if (found) {
      return found
    }
  }
  return null
}

/**
 * "Ask Claude" (S7-T1): whether any check matches an added line, comment lines included. Unlike
 * R03, it keeps the secret-sounding-name checks (S8-C12), so nothing more reaches Claude.
 */
export const hasAnySecret = (hunks: DiffHunks, filename: string): boolean =>
  findFirstTokenOrNameSecret(hunks, filename, true) !== null

const findNameMatch = ({ code, type }: SecretLineContext): string | null => {
  const assignedNames = findAssignedNames(code)
  const rules = type === 'secret' ? SECRET_NAME_RULES : KEYWORD_RULES[type]
  const rule = rules.find((nameRule) => assignedNames.some(nameRule.matches))
  if (rule) return rule.name

  const isGenericSecret = type === 'secret' && GENERIC_SECRET_RULE.regex.test(code)
  return isGenericSecret ? GENERIC_SECRET_RULE.name : null
}

const findValueMatch = ({ code, type }: SecretLineContext): string | null =>
  type === 'secret'
    ? (SECRET_VALUE_RULES.find((scan) => scan.regex.test(code))?.name ?? null)
    : null

const findMatch = (context: SecretLineContext): string | null => {
  const valueMatch = findValueMatch(context)
  if (valueMatch || context.valuesOnly) {
    return valueMatch
  }

  const nameLine = splitCamelCase(context.code)
  return LOW_RISK_LINE.test(nameLine) ? null : findNameMatch({ ...context, code: nameLine })
}

// Secrets in comments are skipped on purpose, except in text "Ask Claude" sends. Only JS/TS files
// are scanned (core.ts).
const removeComments = (line: string): string =>
  BLOCK_COMMENT_LINE.test(line) ? '' : stripTrailingComment(line).trim()

const detectRiskyPatterns = ({
  hunks,
  filename,
  type,
  claimedLines = new Set<number>(),
  valuesOnly,
  withComments,
}: DetectRiskyPatternsArg): Pattern | null => {
  const formatFn = dataFnMap[type]

  for (const [index, line] of hunks.added.entries()) {
    if (claimedLines.has(index)) {
      continue
    }
    const scanned = line.slice(0, SECRET_SCAN_LINE_LIMIT)
    const code = withComments ? scanned.trim() : removeComments(scanned)
    const match = code ? findMatch({ code, type, valuesOnly }) : null
    if (match) {
      claimedLines.add(index)
      return addLineNumber(formatFn({ filename, pattern: match }), hunks.addedLineNumbers?.[index])
    }
  }

  return null
}
