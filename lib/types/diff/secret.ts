import type { DiffHunks } from './hunk'
import type { Pattern } from './pattern'

type Arg = { filename: string; pattern: string }
export type GetHandlerFn = ({ filename, pattern }: Arg) => Pattern

export type SecretScanType = 'secret' | 'apiKey' | 'password' | 'ssh'

export type KeywordScanType = Exclude<SecretScanType, 'secret'>

export type DetectRiskyPatternsArg = {
  hunks: DiffHunks
  filename: string
  type: SecretScanType
  claimedLines?: Set<number>
  /** Only the value rules, which know a secret by its format (test and fixture files). */
  valuesOnly?: boolean
  /** Comment lines too: "Ask Claude" scans text as it will be sent (S7-T1). */
  withComments?: boolean
  /** UI text under a secret-sounding name too: "Ask Claude" holds it back (S8-C9). */
  withUiText?: boolean
}

export interface SecretLineContext {
  code: string
  type: SecretScanType
  valuesOnly?: boolean
  withUiText?: boolean
}

export type SecretScanKind = 'name' | 'value'

export interface SecretScan {
  name: string
  kind: SecretScanKind
  regex: RegExp
}

export type GetSecretReportArg = {
  hunks: DiffHunks
  filename: string
}

// A name assigned a hard-coded value on one line (ASSIGNED_NAME). The name is lowercased; the
// value keeps its opening quote.
export interface AssignedName {
  name: string
  value: string
}

// An R03 name rule: its name, and whether an assigned name on the line is one it looks for.
export interface NameRule {
  name: string
  matches: (assigned: AssignedName) => boolean
}

// A named rule as data: the parts a name may contain, written with `_` (a `.` in the name counts
// as `_`), or its own check on the lowercased name, for a name that doesn't fit a list.
export type NamedRuleData =
  | { name: string; parts: readonly string[] }
  | { name: string; check: (name: string) => boolean }
