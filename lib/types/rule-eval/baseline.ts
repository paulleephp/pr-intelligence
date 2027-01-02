import type { MissedRule } from './score'

/** What the rules get wrong on the labelled cases: each false alarm and each miss. */
export interface Deviations {
  falseAlarms: MissedRule[]
  misses: MissedRule[]
}

/** One known deviation. `why` says why it's kept on purpose, when it is. */
export interface BaselineEntry extends MissedRule {
  why?: string
}

/** scripts/rule-eval/baseline.json: the deviations known today, which the CI test allows. */
export interface RuleEvalBaseline {
  falseAlarms: BaselineEntry[]
  misses: BaselineEntry[]
}
