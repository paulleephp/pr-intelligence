import { ruleEvalBaselineSchema } from '../schemas/rule-eval'
import type { BaselineEntry, Deviations, RuleEvalBaseline } from '../types/rule-eval/baseline'
import type { EvalCase, MissedRule } from '../types/rule-eval/score'
import { evaluateCases, parseCases } from './evaluate'

const INDENT = '    '
const EMPTY_BASELINE: RuleEvalBaseline = { falseAlarms: [], misses: [] }

// Compares by code unit, not locale, so --update-baseline sorts the same on every machine.
const compareText = (a: string, b: string): number => {
  if (a < b) {
    return -1
  }

  return a > b ? 1 : 0
}

const byCaseThenRule = (a: MissedRule, b: MissedRule): number =>
  compareText(a.caseId, b.caseId) || compareText(a.ruleId, b.ruleId)

const entryKey = ({ caseId, ruleId }: MissedRule): string => `${caseId} ${ruleId}`

/** The false alarms and misses on these cases, each list sorted by case, then rule. */
export const findDeviations = (cases: EvalCase[]): Deviations => {
  const { falseAlarms, misses } = evaluateCases(cases)
  return {
    falseAlarms: [...falseAlarms].sort(byCaseThenRule),
    misses: [...misses].sort(byCaseThenRule),
  }
}

// Each deviation, with the `why` note it had in the old list, if any.
const withNotes = (deviations: MissedRule[], previous: BaselineEntry[]): BaselineEntry[] => {
  const notes = new Map<string, string>()
  for (const entry of previous) {
    if (entry.why) {
      notes.set(entryKey(entry), entry.why)
    }
  }

  return deviations.map(({ caseId, ruleId }) => {
    const why = notes.get(entryKey({ caseId, ruleId }))
    return why ? { caseId, ruleId, why } : { caseId, ruleId }
  })
}

/** The new baseline: today's deviations, keeping the `why` notes of the old one. */
export const toBaseline = (
  deviations: Deviations,
  previous: RuleEvalBaseline,
): RuleEvalBaseline => ({
  falseAlarms: withNotes(deviations.falseAlarms, previous.falseAlarms),
  misses: withNotes(deviations.misses, previous.misses),
})

// `{ "caseId": "…", "ruleId": "…" }`, spaced as Biome formats JSON.
const entryLine = (entry: BaselineEntry): string => {
  const fields = Object.entries(entry).map(([key, value]) => `"${key}": ${JSON.stringify(value)}`)
  return `{ ${fields.join(', ')} }`
}

const listLines = (name: keyof RuleEvalBaseline, entries: BaselineEntry[]): string => {
  if (entries.length === 0) {
    return `  "${name}": []`
  }

  const lines = entries.map((entry) => `${INDENT}${entryLine(entry)}`)
  return `  "${name}": [\n${lines.join(',\n')}\n  ]`
}

/**
 * The baseline as JSON with one entry per line, so each change shows as one line in a diff. Keep
 * `why` notes short: Biome splits a line over 100 characters.
 */
export const formatBaseline = (baseline: RuleEvalBaseline): string => {
  const falseAlarms = listLines('falseAlarms', baseline.falseAlarms)
  const misses = listLines('misses', baseline.misses)
  return `{\n${falseAlarms},\n${misses}\n}\n`
}

/**
 * The text of the new baseline.json, from parsed case files and the old baseline (undefined when
 * there's none yet). Throws on a bad case file or baseline.
 */
export const updatedBaseline = (rawCases: unknown[], rawPrevious: unknown): string => {
  const deviations = findDeviations(parseCases(rawCases))
  const previous =
    rawPrevious === undefined ? EMPTY_BASELINE : ruleEvalBaselineSchema.parse(rawPrevious)
  return formatBaseline(toBaseline(deviations, previous))
}
