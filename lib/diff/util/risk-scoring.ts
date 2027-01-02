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
  R04: {
    condition: 'Crypto algo changed',
    severity: Severity.High,
  },
  R05: {
    condition: 'Password hashing changed',
    severity: Severity.Medium,
  },
  R06: {
    condition: 'Security-sensitive path modified',
    severity: Severity.Low,
  },
  R07: {
    condition: 'Unsafe navigation: window.location assigned from a dynamic value',
    severity: Severity.High,
  },
  R08: {
    condition: 'Dangerous code execution or DOM sink introduced',
    severity: Severity.High,
  },
  // Medium: a weakness, not directly exploitable like a removed auth check.
  R09: {
    condition: 'Hard-coded OAuth state or nonce',
    severity: Severity.Medium,
  },
  // High: SQL injection, OWASP A05, CWE-89.
  R10: {
    condition: 'SQL built from strings',
    severity: Severity.High,
  },
  // High: any server is trusted, OWASP A04, CWE-295.
  R11: {
    condition: 'TLS certificate checks turned off',
    severity: Severity.High,
  },
  // High: a forged or expired token is accepted, OWASP A07, CWE-347.
  R12: {
    condition: 'JWT not verified',
    severity: Severity.High,
  },
  // Medium: a guessable secret, OWASP A04, CWE-338.
  R13: {
    condition: 'Math.random() used for a secret',
    severity: Severity.Medium,
  },
  // High: a failed auth check lets the request through, OWASP A10, CWE-636.
  R14: {
    condition: 'Auth check may fail open',
    severity: Severity.High,
  },
  // Medium: any site can read signed-in responses, OWASP A01, CWE-942.
  R15: {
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
