// The R03-in-tests study's numbers: for each half and rule, how many lines R03 finds in test files
// and how they were labelled. Lines with no label yet are counted as unlabelled, not left out.
import type { LineFinding } from './scan'
import type { LabelRecord } from './sources'

type Tally = Record<string, number>

export type R03Report = {
  scanned: { prs: number; prsWithTests: number; testFiles: number; addedLines: number }
  /** Per half, then per rule message: the label counts, `unlabelled` included. */
  halves: Record<string, Record<string, Tally>>
  /** How many labels each labeller gave. */
  labellers: Tally
}

const RULE_PREFIX = /^Potential (?:secret|API key|password) detected: /

/** `Potential secret detected: AWS_ACCESS_KEY` → `AWS_ACCESS_KEY`; the JWT message → `JWT`. */
export const ruleName = (message: string): string =>
  message.startsWith('JWT') ? 'JWT' : message.replace(RULE_PREFIX, '')

const bump = (tally: Tally, key: string): void => {
  tally[key] = (tally[key] ?? 0) + 1
}

export const buildReport = (
  scanned: R03Report['scanned'],
  findings: readonly LineFinding[],
  labels: readonly LabelRecord[],
): R03Report => {
  const byKey = new Map(labels.map((label) => [label.key, label]))
  const halves: R03Report['halves'] = {}
  const labellers: Tally = {}
  for (const finding of findings) {
    halves[finding.half] ??= {}
    const rules = halves[finding.half]
    const rule = ruleName(finding.message)
    rules[rule] ??= {}
    const tally = rules[rule]
    const label = byKey.get(finding.key)
    bump(tally, label?.label ?? 'unlabelled')
    if (label) bump(labellers, label.labeller)
  }
  return { scanned, halves, labellers }
}
