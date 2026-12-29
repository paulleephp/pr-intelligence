import type { DiffHunks } from '@/types/diff/hunk'
import type { Pattern } from '@/types/diff/pattern'
import type {
  DetectRiskyPatternsArg,
  GetHandlerFn,
  GetSecretReportArg,
  SecretLineContext,
  SecretScanType,
} from '@/types/diff/secret'
import type { SecretAnalysis } from '@/types/pr/metadata'
import { SECRET_SCAN_LINE_LIMIT } from './constants/secret/line-filters'
import { GENERIC_SECRET_RULE } from './constants/secret/rule-builders'
import { KEYWORD_RULES, SECRET_NAME_RULES, SECRET_VALUE_RULES } from './constants/secret/rules'
import { BLOCK_COMMENT_LINE, LOW_RISK_LINE } from './regex/secret/line-filters'
import { findAssignedNames } from './util/assigned-names'
import { withLine } from './util/finding-id'
import {
  getApiKeyFoundData,
  getPasswordFoundData,
  getSecretFoundData,
  getSSHFoundData,
} from './util/format-data'
import { splitCamelCase } from './util/split-camel-case'
import { stripTrailingComment } from './util/strip-comment'
import { isTestPath } from './util/test-path'
import { isUiText } from './util/ui-text'

const dataFnMap: Record<SecretScanType, GetHandlerFn> = {
  secret: getSecretFoundData,
  ssh: getSSHFoundData,
  password: getPasswordFoundData,
  apiKey: getApiKeyFoundData,
}

const SECRET_SCAN_ORDER: readonly SecretScanType[] = ['secret', 'apiKey', 'password', 'ssh']

// In a test or fixture file, a secret-sounding name with a quoted value is almost always a dummy,
// so only the value rules run there: a real token's format, such as `ghp_` or a private key
// header, is worth flagging wherever it's committed (S7.2-T24, the user, 2026-12-25).
export const getSecretsReport = ({ hunks, filename }: GetSecretReportArg): SecretAnalysis => {
  const claimedLines = new Set<number>()
  const valuesOnly = isTestPath(filename)
  const results = {} as Record<SecretScanType, Pattern | null>
  for (const type of SECRET_SCAN_ORDER) {
    const scans = !valuesOnly || type === 'secret'
    results[type] = scans
      ? detectRiskyPatterns({ hunks, filename, type, claimedLines, valuesOnly })
      : null
  }
  return { filename, ...results }
}

export const detectSecrets = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: 'secret' })

export const detectAPIKeys = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: 'apiKey' })

export const detectPasswords = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: 'password' })

export const detectSSHKeys = (hunks: DiffHunks, filename: string): Pattern | null =>
  detectRiskyPatterns({ hunks, filename, type: 'ssh' })

/**
 * "Ask Claude" (S7-T1): whether any scan matches an added line, comment lines and UI text
 * included, so it holds back everything it did before S8-C9.
 */
export const hasAnySecret = (hunks: DiffHunks, filename: string): boolean =>
  SECRET_SCAN_ORDER.some(
    (type) =>
      detectRiskyPatterns({ hunks, filename, type, withComments: true, withUiText: true }) !== null,
  )

// UI text under a secret-sounding name isn't a secret (S8-C9, util/ui-text.ts). When every name
// on the line holds UI text, the catch-all `*_secret` rule doesn't run either.
const findNameMatch = ({ code, type, withUiText }: SecretLineContext): string | null => {
  const assignedNames = findAssignedNames(code)
  const names = withUiText ? assignedNames : assignedNames.filter((name) => !isUiText(name))
  const rules = type === 'secret' ? SECRET_NAME_RULES : KEYWORD_RULES[type]
  const rule = rules.find((nameRule) => names.some(nameRule.matches))
  if (rule) return rule.name

  const onlyUiText = assignedNames.length > 0 && names.length === 0
  const isGenericSecret = type === 'secret' && !onlyUiText && GENERIC_SECRET_RULE.regex.test(code)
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
  withUiText,
}: DetectRiskyPatternsArg): Pattern | null => {
  const formatFn = dataFnMap[type]

  for (const [index, line] of hunks.added.entries()) {
    if (claimedLines.has(index)) {
      continue
    }
    const scanned = line.slice(0, SECRET_SCAN_LINE_LIMIT)
    const code = withComments ? scanned.trim() : removeComments(scanned)
    const match = code ? findMatch({ code, type, valuesOnly, withUiText }) : null
    if (match) {
      claimedLines.add(index)
      return withLine(formatFn({ filename, pattern: match }), hunks.addedLineNumbers?.[index])
    }
  }

  return null
}
