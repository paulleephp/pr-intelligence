import type { MessageFn } from '@/types/diff/finding'
import type { DiffHunks } from '@/types/diff/hunk'
import type { Pattern } from '@/types/diff/pattern'
import type { CodeAnalysis, CodePatternFindings, CodeReportArg } from '@/types/pr/metadata'
import { AUTH_PATTERNS, CRYPTO_ALGO_PATTERNS, PASSWORD_HASHING_PATTERNS } from './change-detection'
import { detectDependencyChanges } from './dependency'
import { DANGEROUS_CODE_PATTERNS } from './regex/dangerous-code'
import { UNSAFE_NAVIGATION_PATTERNS } from './regex/navigation'
import { PROD_CONFIG_CHANGE_PATTERNS } from './regex/prod-config'
import { verboseRegex } from './regex/verbose'
import { withLine } from './util/finding-id'
import { findRegexFinding } from './util/regex-finding'
import { RISK_RULES, type RiskRuleId } from './util/risk-scoring'

// RX-024: a pattern that is a single word (letters, digits, `_`), so it's matched as a whole word.
//   Matches: `md5`  Doesn't match: `pbkdf2Sync(`  (rules.R012.test.ts, rules.R013.test.ts)
const WORD_PATTERN = /^\w+$/

const lineMatches = (lowerLine: string, pattern: string): boolean => {
  const lowerPattern = pattern.toLowerCase()
  if (WORD_PATTERN.test(lowerPattern)) {
    // RX-025: the word as a whole word, so `des` isn't found in `description`.
    //   Matches: `des` in `createCipheriv("des-ede3-cbc", …)`
    //   Doesn't match: `des` in `item.description`  (rules.R012.test.ts)
    return verboseRegex`\b ${lowerPattern} \b`.test(lowerLine)
  }
  return lowerLine.includes(lowerPattern)
}

const findCodeFinding = (
  { added, addedLineNumbers }: DiffHunks,
  filename: string,
  patterns: readonly string[],
  ruleId: RiskRuleId,
  buildMessage: MessageFn,
): Pattern | null => {
  for (const [index, line] of added.entries()) {
    const lowerLine = line.toLowerCase()
    const match = patterns.find((pattern) => lineMatches(lowerLine, pattern))

    if (match) {
      const finding: Pattern = {
        ruleId,
        severity: RISK_RULES[ruleId].severity,
        filename,
        message: buildMessage(filename, match),
        evidence: line.trim(),
      }
      return withLine(finding, addedLineNumbers?.[index])
    }
  }
  return null
}

const asNetRemovedLines = (hunks: DiffHunks): DiffHunks => {
  const addedTrimmed = new Set(hunks.added.map((line) => line.trim()))
  const added = hunks.removed.filter((line) => !addedTrimmed.has(line.trim()))
  return { added, removed: [], context: [] }
}

const findAuthCheckChange = (hunks: DiffHunks, filename: string): Pattern | null => {
  const removedAuthCheck = findCodeFinding(
    asNetRemovedLines(hunks),
    filename,
    AUTH_PATTERNS,
    'R002',
    (f, m) => `Authentication/authorization check removed in ${f}: "${m}"`,
  )
  return (
    removedAuthCheck ??
    findCodeFinding(
      hunks,
      filename,
      AUTH_PATTERNS,
      'R002',
      (f, m) => `Authentication/authorization logic changed in ${f}: "${m}"`,
    )
  )
}

const getCodePatternFindings = (hunks: DiffHunks, filename: string): CodePatternFindings => {
  const authPatterns = findAuthCheckChange(hunks, filename)
  const passwordHashingPatterns = findCodeFinding(
    hunks,
    filename,
    PASSWORD_HASHING_PATTERNS,
    'R013',
    (f, m) => `Password hashing change detected in ${f}: "${m}"`,
  )
  const cryptoAlgoPatterns = findCodeFinding(
    hunks,
    filename,
    CRYPTO_ALGO_PATTERNS,
    'R012',
    (f, m) => `Insecure crypto algorithm detected in ${f}: "${m}"`,
  )
  const unsafeNavigation = findRegexFinding(
    hunks,
    filename,
    UNSAFE_NAVIGATION_PATTERNS,
    'R015',
    (f, m) => `Unsafe navigation: window.location assigned from a dynamic value in ${f}: "${m}"`,
  )
  const dangerousCodeCalls = findRegexFinding(
    hunks,
    filename,
    DANGEROUS_CODE_PATTERNS,
    'R016',
    (f, m) => `Dangerous code execution or DOM sink introduced in ${f}: "${m}"`,
  )
  return {
    authPatterns,
    passwordHashingPatterns,
    cryptoAlgoPatterns,
    unsafeNavigation,
    dangerousCodeCalls,
  }
}

const NO_CODE_PATTERN_FINDINGS: CodePatternFindings = {
  authPatterns: null,
  passwordHashingPatterns: null,
  cryptoAlgoPatterns: null,
  unsafeNavigation: null,
  dangerousCodeCalls: null,
}

export const getCodeReport = ({
  hunks,
  filename,
  scanCodePatterns = true,
}: CodeReportArg): CodeAnalysis => {
  const codePatternFindings = scanCodePatterns
    ? getCodePatternFindings(hunks, filename)
    : NO_CODE_PATTERN_FINDINGS
  const prodConfigChanges = findRegexFinding(
    hunks,
    filename,
    PROD_CONFIG_CHANGE_PATTERNS,
    'R009',
    (f, m) => `Production configuration change detected in ${f}: "${m}"`,
  )
  const dependencyChanges = detectDependencyChanges(hunks, filename)

  return { filename, ...codePatternFindings, prodConfigChanges, dependencyChanges }
}
