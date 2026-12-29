import type { MessageFn } from '@/lib/types/diff/finding'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { CodeAnalysis, CodePatternFindings, CodeReportArg } from '@/lib/types/pr/metadata'
import { findAuthCheckChanges } from './auth-checks'
import { CRYPTO_ALGO_PATTERNS, PASSWORD_HASHING_PATTERNS } from './change-detection'
import { findOpenCors } from './cors'
import { findFailOpenCatch } from './fail-open'
import { DANGEROUS_CODE_PATTERNS } from './regex/dangerous-code'
import { JWT_DECODE, JWT_UNVERIFIED_PATTERNS, JWT_VERIFY_CALL } from './regex/jwt'
import { UNSAFE_NAVIGATION_PATTERNS } from './regex/navigation'
import { LITERAL_STATE_OR_NONCE, OAUTH_REQUEST_PARAM } from './regex/oauth'
import { SQL_FROM_STRINGS } from './regex/sql'
import { TLS_CHECK_OFF_PATTERNS } from './regex/tls'
import { withLine } from './util/finding-id'
import { firstUse } from './util/first-use'
import { findMatch } from './util/line-match'
import { findRegexFinding } from './util/regex-finding'
import { RISK_RULES, type RiskRuleId } from './util/risk-scoring'
import { isTestPath } from './util/test-path'
import { findWeakRandomSecret } from './weak-random'

const findCodeFinding = (
  { added, addedLineNumbers }: DiffHunks,
  filename: string,
  patterns: readonly string[],
  ruleId: RiskRuleId,
  buildMessage: MessageFn,
  regexes: readonly RegExp[] = [],
): Pattern | null => {
  const hit = firstUse(added, (line) => findMatch(line, patterns, regexes), addedLineNumbers)
  if (!hit) return null
  const finding: Pattern = {
    ruleId,
    severity: RISK_RULES[ruleId].severity,
    filename,
    message: buildMessage(filename, hit.match),
    evidence: added[hit.index].trim(),
  }
  return withLine(finding, addedLineNumbers?.[hit.index])
}

// R14: decode() counts only when no verify call shows in the patch, added or unchanged lines,
// as code often decodes a token it has verified.
const jwtPatterns = ({ added, context }: DiffHunks): readonly RegExp[] =>
  [...added, ...context].some((line) => JWT_VERIFY_CALL.test(line))
    ? JWT_UNVERIFIED_PATTERNS
    : [JWT_DECODE, ...JWT_UNVERIFIED_PATTERNS]

const getCodePatternFindings = (hunks: DiffHunks, filename: string): CodePatternFindings => {
  const authPatterns = findAuthCheckChanges(hunks, filename)
  const passwordHashingPatterns = findCodeFinding(
    hunks,
    filename,
    PASSWORD_HASHING_PATTERNS,
    'R07',
    (f, m) => `Password hashing change detected in ${f}: "${m}"`,
  )
  const cryptoAlgoPatterns = findCodeFinding(
    hunks,
    filename,
    CRYPTO_ALGO_PATTERNS,
    'R06',
    (f, m) => `Insecure crypto algorithm detected in ${f}: "${m}"`,
  )
  const unsafeNavigation = findRegexFinding(
    hunks,
    filename,
    UNSAFE_NAVIGATION_PATTERNS,
    'R09',
    (f, m) => `Unsafe navigation: window.location assigned from a dynamic value in ${f}: "${m}"`,
  )
  const dangerousCodeCalls = findRegexFinding(
    hunks,
    filename,
    DANGEROUS_CODE_PATTERNS,
    'R10',
    (f, m) => `Dangerous code execution or DOM sink introduced in ${f}: "${m}"`,
  )
  const fixedOAuthState = findRegexFinding(
    hunks,
    filename,
    [LITERAL_STATE_OR_NONCE],
    'R11',
    (f, m) => `Hard-coded OAuth state or nonce in ${f}: "${m}"`,
    OAUTH_REQUEST_PARAM,
  )
  const tlsChecksOff = findRegexFinding(
    hunks,
    filename,
    TLS_CHECK_OFF_PATTERNS,
    'R13',
    (f, m) => `TLS certificate checks turned off in ${f}: "${m}"`,
  )
  const sqlFromStrings = findRegexFinding(
    hunks,
    filename,
    [SQL_FROM_STRINGS],
    'R12',
    (f, m) => `SQL built from strings in ${f}: "${m}"`,
  )
  const unverifiedJwt = findRegexFinding(
    hunks,
    filename,
    jwtPatterns(hunks),
    'R14',
    (f, m) => `JWT not verified in ${f}: "${m}"`,
  )
  const failOpenCatch = findFailOpenCatch(hunks, filename)
  const weakRandomSecret = findWeakRandomSecret(hunks, filename)
  const openCors = findOpenCors(hunks, filename)
  return {
    authPatterns,
    passwordHashingPatterns,
    cryptoAlgoPatterns,
    unsafeNavigation,
    dangerousCodeCalls,
    fixedOAuthState,
    tlsChecksOff,
    sqlFromStrings,
    unverifiedJwt,
    failOpenCatch,
    weakRandomSecret,
    openCors,
  }
}

// A test or fixture file's code doesn't run in production, and its strings often quote the very
// code the rules look for, such as '@Public()' (S7.2-T24, the user, 2026-12-25).
const NO_CODE_FINDINGS: CodePatternFindings = {
  authPatterns: [],
  passwordHashingPatterns: null,
  cryptoAlgoPatterns: null,
  unsafeNavigation: null,
  dangerousCodeCalls: null,
  fixedOAuthState: null,
  tlsChecksOff: null,
  sqlFromStrings: null,
  unverifiedJwt: null,
  failOpenCatch: null,
  weakRandomSecret: null,
  openCors: null,
}

// Runs on JS/TS files only (core.ts), and not on test or fixture files.
export const getCodeReport = ({ hunks, filename }: CodeReportArg): CodeAnalysis => ({
  filename,
  ...(isTestPath(filename) ? NO_CODE_FINDINGS : getCodePatternFindings(hunks, filename)),
})
