import type { PatternSeverity } from '@/types/diff/pattern'
import { Severity } from '../constants/severity'

export type RiskRuleId = keyof typeof RISK_RULES

export const RISK_RULES = {
  R001: {
    condition: 'Authentication files modified',
    severity: Severity.Low,
  },
  R002: {
    condition: 'Authentication check potentially removed',
    severity: Severity.High,
  },
  R007: {
    condition: 'Private key/api key pattern detected',
    severity: Severity.Critical,
  },
  // The whole PR, not a file. Its severity comes from REVIEW_SIZE_BANDS; this is the lowest band.
  R008: {
    condition: 'Review size',
    severity: Severity.Low,
  },
  R010: {
    condition: 'Test files removed',
    severity: Severity.Medium,
  },
  R012: {
    condition: 'Crypto algo changed',
    severity: Severity.High,
  },
  R013: {
    condition: 'Password hashing changed',
    severity: Severity.Medium,
  },
  R014: {
    condition: 'Security-sensitive path modified',
    severity: Severity.Low,
  },
  R015: {
    condition: 'Unsafe navigation: window.location assigned from a dynamic value',
    severity: Severity.High,
  },
  R016: {
    condition: 'Dangerous code execution or DOM sink introduced',
    severity: Severity.High,
  },
  // Medium (the user, 2026-12-26, S8-C2): any site can read signed-in responses, OWASP A01,
  // CWE-942.
  R025: {
    condition: 'CORS open to every site with credentials',
    severity: Severity.Medium,
  },
} as const

export const SEVERITY_RANK: Record<PatternSeverity, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
}
