import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type { RiskRuleId } from '@/lib/types/diff/rule'
import { Severity } from '../constants/severity'

export type { RiskRuleId }

export const RISK_RULES = {
  R01: {
    condition: 'Authentication files modified',
    severity: Severity.Low,
  },
  R02: {
    condition: 'Authentication check potentially removed',
    severity: Severity.High,
  },
  R03: {
    condition: 'Private key/api key pattern detected',
    severity: Severity.Critical,
  },
  // The whole PR, not a file. Its severity comes from REVIEW_SIZE_BANDS; this is the lowest band.
  R04: {
    condition: 'Review size',
    severity: Severity.Low,
  },
  R05: {
    condition: 'Test files removed',
    severity: Severity.Medium,
  },
  R06: {
    condition: 'Crypto algo changed',
    severity: Severity.High,
  },
  R07: {
    condition: 'Password hashing changed',
    severity: Severity.Medium,
  },
  R08: {
    condition: 'Security-sensitive path modified',
    severity: Severity.Low,
  },
  R09: {
    condition: 'Unsafe navigation: window.location assigned from a dynamic value',
    severity: Severity.High,
  },
  R10: {
    condition: 'Dangerous code execution or DOM sink introduced',
    severity: Severity.High,
  },
  // Medium (the user, 2026-12-25, S7.2-T22): a weakness, not directly exploitable like a removed
  // auth check.
  R11: {
    condition: 'Hard-coded OAuth state or nonce',
    severity: Severity.Medium,
  },
  // High (the user, 2026-12-26, S8-C2): SQL injection, OWASP A05, CWE-89.
  R12: {
    condition: 'SQL built from strings',
    severity: Severity.High,
  },
  // High (the user, 2026-12-26, S8-C2): any server is trusted, OWASP A04, CWE-295.
  R13: {
    condition: 'TLS certificate checks turned off',
    severity: Severity.High,
  },
  // High (the user, 2026-12-26, S8-C2): a forged or expired token is accepted, OWASP A07,
  // CWE-347.
  R14: {
    condition: 'JWT not verified',
    severity: Severity.High,
  },
  // Medium (the user, 2026-12-26, S8-C2): a guessable secret, OWASP A04, CWE-338.
  R15: {
    condition: 'Math.random() used for a secret',
    severity: Severity.Medium,
  },
  // High (the user, 2026-12-26, S8-C2): a failed auth check lets the request through, OWASP
  // A10, CWE-636.
  R16: {
    condition: 'Auth check may fail open',
    severity: Severity.High,
  },
  // Medium (the user, 2026-12-26, S8-C2): any site can read signed-in responses, OWASP A01,
  // CWE-942.
  R17: {
    condition: 'CORS open to every site with credentials',
    severity: Severity.Medium,
  },
} as const satisfies Record<RiskRuleId, unknown>

export const SEVERITY_RANK: Record<PatternSeverity, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
}
