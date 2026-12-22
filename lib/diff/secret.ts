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
import {
  getApiKeyFoundData,
  getPasswordFoundData,
  getSecretFoundData,
  getSSHFoundData,
} from './util/format-data'
import { splitCamelCase } from './util/split-camel-case'
import { stripTrailingComment } from './util/strip-comment'
import { isTestPath } from './util/test-path'

const dataFnMap: Record<SecretScanType, GetHandlerFn> = {
  secret: getSecretFoundData,
  ssh: getSSHFoundData,
  password: getPasswordFoundData,
  apiKey: getApiKeyFoundData,
}

const SECRET_SCAN_ORDER: readonly SecretScanType[] = ['secret', 'apiKey', 'password', 'ssh']

export const getSecretsReport = ({ hunks, filename }: GetSecretReportArg): SecretAnalysis => {
  const claimedLines = new Set<number>()
  const skipScan = isTestPath(filename)
  const results = {} as Record<SecretScanType, Pattern | null>
  for (const type of SECRET_SCAN_ORDER) {
    results[type] = skipScan ? null : detectRiskyPatterns({ hunks, filename, type, claimedLines })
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
  if (valueMatch) {
    return valueMatch
  }
  const nameLine = splitCamelCase(context.code)
  return LOW_RISK_LINE.test(nameLine) ? null : findNameMatch({ ...context, code: nameLine })
}

// Secrets in comments are skipped on purpose. Only JS/TS files are scanned (core.ts).
const removeComments = (line: string): string =>
  BLOCK_COMMENT_LINE.test(line) ? '' : stripTrailingComment(line).trim()

const detectRiskyPatterns = ({
  hunks,
  filename,
  type,
  claimedLines = new Set<number>(),
}: DetectRiskyPatternsArg): Pattern | null => {
  const formatFn = dataFnMap[type]

  for (const [index, line] of hunks.added.entries()) {
    if (claimedLines.has(index)) {
      continue
    }
    const code = removeComments(line.slice(0, SECRET_SCAN_LINE_LIMIT))
    const match = code ? findMatch({ code, type }) : null
    if (match) {
      claimedLines.add(index)
      const finding = formatFn({ filename, pattern: match })
      const lineNumber = hunks.addedLineNumbers?.[index]
      if (lineNumber) {
        finding.line = lineNumber
      }
      return finding
    }
  }

  return null
}
