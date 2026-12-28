import type { Pattern } from '../diff/pattern'
import type { Eligibility } from './ask-claude'
import type { LineExcerpt } from './message'

/** A finding that stays out of the prompt, and why. */
export interface HeldFinding {
  kind: 'held'
  eligibility: Eligibility
}

/** A finding past every check: it goes in the prompt unless its rule's cap is full. */
export interface SendableFinding {
  kind: 'sendable'
  finding: Pattern
  excerpt: LineExcerpt
}

/** What "Ask Claude" decides for one finding before the cap (S7-T1). */
export type Decision = HeldFinding | SendableFinding
