import type { MessageFn } from '@/types/diff/finding'
import type { DiffHunks } from '@/types/diff/hunk'
import type { Pattern } from '@/types/diff/pattern'
import type { CodeAnalysis, CodePatternFindings, CodeReportArg } from '@/types/pr/metadata'
import { AUTH_PATTERNS, CRYPTO_ALGO_PATTERNS, PASSWORD_HASHING_PATTERNS } from './change-detection'
import { AUTH_CHECK_PATTERNS, REMOVED_AUTH_CHECK_PATTERNS } from './regex/auth-check'
import { DANGEROUS_CODE_PATTERNS } from './regex/dangerous-code'
import { UNSAFE_NAVIGATION_PATTERNS } from './regex/navigation'
import { verboseRegex } from './regex/verbose'
import { withLine } from './util/finding-id'
import { findRegexFinding } from './util/regex-finding'
import { RISK_RULES, type RiskRuleId } from './util/risk-scoring'

// A pattern that is a single word (letters, digits, `_`), so it's matched as a whole word.
//   Matches: `md5`  Doesn't match: `pbkdf2Sync(`  (rules.R012.test.ts, rules.R013.test.ts)
const WORD_PATTERN = /^\w+$/

const lineMatches = (lowerLine: string, pattern: string): boolean => {
  const lowerPattern = pattern.toLowerCase()
  if (WORD_PATTERN.test(lowerPattern)) {
    // The word as a whole word, so `des` isn't found in `description`.
    //   Matches: `des` in `createCipheriv("des-ede3-cbc", …)`
    //   Doesn't match: `des` in `item.description`  (rules.R012.test.ts)
    return verboseRegex`\b ${lowerPattern} \b`.test(lowerLine)
  }
  return lowerLine.includes(lowerPattern)
}

// The first plain pattern found in the line, else the text the first matching regex found.
const findMatch = (
  line: string,
  patterns: readonly string[],
  regexes: readonly RegExp[],
): string | null => {
  const lowerLine = line.toLowerCase()
  for (const pattern of patterns) {
    if (lineMatches(lowerLine, pattern)) {
      return pattern
    }
  }

  for (const regex of regexes) {
    const regexMatch = regex.exec(line)
    if (regexMatch) {
      return regexMatch[0].trim()
    }
  }
  return null
}

const findCodeFinding = (
  { added, addedLineNumbers }: DiffHunks,
  filename: string,
  patterns: readonly string[],
  ruleId: RiskRuleId,
  buildMessage: MessageFn,
  regexes: readonly RegExp[] = [],
): Pattern | null => {
  for (const [index, line] of added.entries()) {
    const match = findMatch(line, patterns, regexes)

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

const countMatching = (lines: string[], regexes: readonly RegExp[]): number =>
  lines.filter((line) => regexes.some((regex) => regex.test(line))).length

// A throw edited in place (a new message, other quotes, split over lines) is removed and added
// again, so removed throws count only when the file loses more of them than it gains.
const removedThrowPatterns = ({ added, removed }: DiffHunks): readonly RegExp[] =>
  countMatching(removed, REMOVED_AUTH_CHECK_PATTERNS) >
  countMatching(added, REMOVED_AUTH_CHECK_PATTERNS)
    ? REMOVED_AUTH_CHECK_PATTERNS
    : []

const findAuthCheckChange = (hunks: DiffHunks, filename: string): Pattern | null => {
  const removedAuthCheck = findCodeFinding(
    asNetRemovedLines(hunks),
    filename,
    AUTH_PATTERNS,
    'R002',
    (f, m) => `Authentication/authorization check removed in ${f}: "${m}"`,
    [...AUTH_CHECK_PATTERNS, ...removedThrowPatterns(hunks)],
  )
  return (
    removedAuthCheck ??
    findCodeFinding(
      hunks,
      filename,
      AUTH_PATTERNS,
      'R002',
      (f, m) => `Authentication/authorization logic changed in ${f}: "${m}"`,
      AUTH_CHECK_PATTERNS,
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

// Runs on JS/TS files only (core.ts).
export const getCodeReport = ({ hunks, filename }: CodeReportArg): CodeAnalysis => ({
  filename,
  ...getCodePatternFindings(hunks, filename),
})
