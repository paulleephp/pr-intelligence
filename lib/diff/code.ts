import type { MessageFn } from '@/types/diff/finding'
import type { DiffHunks } from '@/types/diff/hunk'
import type { AuthCheckChange, Pattern } from '@/types/diff/pattern'
import type { CodeAnalysis, CodePatternFindings, CodeReportArg } from '@/types/pr/metadata'
import { AUTH_PATTERNS, CRYPTO_ALGO_PATTERNS, PASSWORD_HASHING_PATTERNS } from './change-detection'
import { AUTH_CHECK_PATTERNS, REMOVED_AUTH_CHECK_PATTERNS } from './regex/auth-check'
import { DANGEROUS_CODE_PATTERNS } from './regex/dangerous-code'
import { UNSAFE_NAVIGATION_PATTERNS } from './regex/navigation'
import { verboseRegex } from './regex/verbose'
import { withLine, withOldLine } from './util/finding-id'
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

const countMatching = (lines: string[], regexes: readonly RegExp[]): number =>
  lines.filter((line) => regexes.some((regex) => regex.test(line))).length

// A throw edited in place (a new message, other quotes, split over lines) is removed and added
// again, so removed throws count only when the file loses more of them than it gains.
const removedThrowPatterns = ({ added, removed }: DiffHunks): readonly RegExp[] =>
  countMatching(removed, REMOVED_AUTH_CHECK_PATTERNS) >
  countMatching(added, REMOVED_AUTH_CHECK_PATTERNS)
    ? REMOVED_AUTH_CHECK_PATTERNS
    : []

/** How far below a removed check line its throw may be and still count as the same check. */
const MAX_LINES_FROM_CHECK_TO_THROW = 3

const AUTH_CHECK_MESSAGE: Record<AuthCheckChange, MessageFn> = {
  removed: (f, m) => `Authentication/authorization check removed in ${f}: "${m}"`,
  changed: (f, m) => `Authentication/authorization logic changed in ${f}: "${m}"`,
}

const authCheck = (
  filename: string,
  line: string,
  match: string,
  change: AuthCheckChange,
): Pattern => ({
  ruleId: 'R002',
  severity: RISK_RULES.R002.severity,
  filename,
  message: AUTH_CHECK_MESSAGE[change](filename, match),
  evidence: line.trim(),
  change,
})

// Where a removed line was: its old line number, or its index among removed lines when the
// patch gave no numbers.
const positionOf = (hunks: DiffHunks, index: number): number =>
  hunks.removedLineNumbers?.[index] ?? index

// How many times each trimmed line appears, so a moved line cancels only one copy: a PR that
// removes 12 identical checks and adds one back still removes 11.
const countCopies = (lines: string[]): Map<string, number> => {
  const copies = new Map<string, number>()
  for (const line of lines) copies.set(line.trim(), (copies.get(line.trim()) ?? 0) + 1)
  return copies
}

// Uses up one copy of the line, if one is left: true when the line was moved, not removed or added.
const takeCopy = (copies: Map<string, number>, line: string): boolean => {
  const left = copies.get(line.trim()) ?? 0
  if (left === 0) return false
  copies.set(line.trim(), left - 1)
  return true
}

// Every removed line with a check, except one the PR adds back unchanged (a moved line), each
// with its line in the old file. A removed throw counts only when no removed check line comes
// shortly before it: `if (!user.hasPermission(…)) {` and its `throw new ForbiddenException(…)`
// are one check, not two.
const findRemovedAuthChecks = (hunks: DiffHunks, filename: string): Pattern[] => {
  const addedCopies = countCopies(hunks.added)
  const throwPatterns = removedThrowPatterns(hunks)
  const findings: Pattern[] = []
  let lastCheck = Number.NEGATIVE_INFINITY
  hunks.removed.forEach((line, index) => {
    const position = positionOf(hunks, index)
    if (takeCopy(addedCopies, line)) return
    const check = findMatch(line, AUTH_PATTERNS, AUTH_CHECK_PATTERNS)
    const throwMatch = check ? null : findMatch(line, [], throwPatterns)
    const sameBlockAsCheck = position - lastCheck <= MAX_LINES_FROM_CHECK_TO_THROW
    const match = check ?? (throwMatch && !sameBlockAsCheck ? throwMatch : null)
    if (check) lastCheck = position
    if (!match) return
    const finding = authCheck(filename, line, match, 'removed')
    findings.push(withOldLine(finding, hunks.removedLineNumbers?.[index]))
  })
  return findings
}

// Every added line with a check, except the added copy of a moved line: a new or changed check,
// with its line in the new file. Moving or reordering checks isn't a change to them.
const findChangedAuthChecks = (hunks: DiffHunks, filename: string): Pattern[] => {
  const removedCopies = countCopies(hunks.removed)
  return hunks.added.flatMap((line, index) => {
    if (takeCopy(removedCopies, line)) return []
    const match = findMatch(line, AUTH_PATTERNS, AUTH_CHECK_PATTERNS)
    if (!match) return []
    return [withLine(authCheck(filename, line, match, 'changed'), hunks.addedLineNumbers?.[index])]
  })
}

// R002 reports every check, not just the first in the file (S7.2-T15): removing one check
// reads very differently from removing twenty. Removed checks come first.
const findAuthCheckChanges = (hunks: DiffHunks, filename: string): Pattern[] => [
  ...findRemovedAuthChecks(hunks, filename),
  ...findChangedAuthChecks(hunks, filename),
]

const getCodePatternFindings = (hunks: DiffHunks, filename: string): CodePatternFindings => {
  const authPatterns = findAuthCheckChanges(hunks, filename)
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
