import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { CodeAnalysis, CodePatternFindings, CodeReportArg } from '@/lib/types/pr/metadata'
import { findAuthCheckChanges } from './auth-checks'
import { CRYPTO_ALGO_PATTERNS, PASSWORD_HASHING_PATTERNS } from './change-detection'
import { findOpenCors } from './cors'
import { findFailOpenCatch } from './fail-open'
import { findUnsafeNavigation } from './navigation'
import { DANGEROUS_CODE_PATTERNS } from './regex/dangerous-code'
import { JWT_DECODE, JWT_UNVERIFIED_PATTERNS, JWT_VERIFY_CALL } from './regex/jwt'
import { LITERAL_STATE_OR_NONCE, OAUTH_REQUEST_PARAM } from './regex/oauth'
import { SQL_FROM_STRINGS } from './regex/sql'
import { TLS_CHECK_OFF_PATTERNS } from './regex/tls'
import { isSkipped } from './util/file-kind'
import { firstNonImportMatch } from './util/first-non-import-match'
import { findMatch } from './util/line-match'
import { buildFindingObject, findRegexFinding, type RuleFindingOptions } from './util/regex-finding'
import { findWeakRandomSecret } from './weak-random'

// findCodeFinding's options: the rule's plain patterns (line-match.ts says how they match).
interface CodeFindingOptions extends RuleFindingOptions {
  patterns: readonly string[]
}

const findCodeFinding = (
  hunks: DiffHunks,
  filename: string,
  { patterns, ruleId, buildMessage }: CodeFindingOptions,
): Pattern | null => {
  const ruleMatchFn = (line: string) => findMatch(line, patterns, [])
  const hit = firstNonImportMatch(hunks.added, ruleMatchFn, hunks.addedLineNumbers)
  if (!hit) return null

  return buildFindingObject(hunks, filename, { hit, ruleId, buildMessage })
}

// R14: decode() counts only when no verify call shows in the patch, added or unchanged lines,
// as code often decodes a token it has verified.
const jwtPatterns = ({ added, context }: DiffHunks): readonly RegExp[] =>
  [...added, ...context].some((line) => JWT_VERIFY_CALL.test(line))
    ? JWT_UNVERIFIED_PATTERNS
    : [JWT_DECODE, ...JWT_UNVERIFIED_PATTERNS]

const getCodePatternFindings = (hunks: DiffHunks, filename: string): CodePatternFindings => {
  const authPatterns = findAuthCheckChanges(hunks, filename)
  const passwordHashingPatterns = findCodeFinding(hunks, filename, {
    ruleId: RULE_IDS.PASSWORD_HASHING,
    patterns: PASSWORD_HASHING_PATTERNS,
    buildMessage: (f, m) => `Password hashing change detected in ${f}: "${m}"`,
  })
  const cryptoAlgoPatterns = findCodeFinding(hunks, filename, {
    ruleId: RULE_IDS.CRYPTO_ALGO,
    patterns: CRYPTO_ALGO_PATTERNS,
    buildMessage: (f, m) => `Insecure crypto algorithm detected in ${f}: "${m}"`,
  })
  const unsafeNavigation = findUnsafeNavigation(hunks, filename)
  const dangerousCodeCalls = findRegexFinding(hunks, filename, {
    ruleId: RULE_IDS.DANGEROUS_CODE,
    patterns: DANGEROUS_CODE_PATTERNS,
    buildMessage: (f, m) => `Dangerous code execution or DOM sink introduced in ${f}: "${m}"`,
  })
  const fixedOAuthState = findRegexFinding(hunks, filename, {
    ruleId: RULE_IDS.OAUTH_STATE,
    patterns: [LITERAL_STATE_OR_NONCE],
    buildMessage: (f, m) => `Hard-coded OAuth state or nonce in ${f}: "${m}"`,
    onlyIf: OAUTH_REQUEST_PARAM,
  })
  const tlsChecksOff = findRegexFinding(hunks, filename, {
    ruleId: RULE_IDS.TLS_CHECK_OFF,
    patterns: TLS_CHECK_OFF_PATTERNS,
    buildMessage: (f, m) => `TLS certificate checks turned off in ${f}: "${m}"`,
  })
  const sqlFromStrings = findRegexFinding(hunks, filename, {
    ruleId: RULE_IDS.SQL_FROM_STRINGS,
    patterns: [SQL_FROM_STRINGS],
    buildMessage: (f, m) => `SQL built from strings in ${f}: "${m}"`,
  })
  const unverifiedJwt = findRegexFinding(hunks, filename, {
    ruleId: RULE_IDS.JWT_UNVERIFIED,
    patterns: jwtPatterns(hunks),
    buildMessage: (f, m) => `JWT not verified in ${f}: "${m}"`,
  })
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

// Runs on JS/TS files only (core.ts), and not on test, fixture or tool config files (S8-C25).
export const getCodeReport = ({ hunks, filename }: CodeReportArg): CodeAnalysis => ({
  filename,
  ...(isSkipped(filename) ? NO_CODE_FINDINGS : getCodePatternFindings(hunks, filename)),
})
