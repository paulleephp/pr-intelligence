export type PatternSeverity = 'low' | 'medium' | 'high' | 'critical'

export type PatternCriteria =
  | 'AUTHENTICATION'
  | 'AUTHORIZATION'
  | 'DATABASE'
  | 'SECURITY'
  | 'CONFIGURATION'
  | 'DEPENDENCIES'

export interface Pattern {
  ruleId: string
  severity: PatternSeverity
  filename: string
  message: string
  evidence?: string
  /** R002 only: whether the check was taken out or is still there in a changed form. */
  change?: AuthCheckChange
  /** The line in the new file; absent for a finding on a removed line. */
  line?: number
  /** The line in the old file, for a finding on a removed line. */
  oldLine?: number
  id?: string
}

/** R002: a check taken out, or one still there in a changed (or new) form. */
export type AuthCheckChange = 'removed' | 'changed'

export type PatternDetail = {
  pattern: string
  ruleId: string
  severity: PatternSeverity
  description: string
}
