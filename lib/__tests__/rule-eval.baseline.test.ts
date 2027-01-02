/**
 * The rule eval as a CI test: every case in scripts/rule-eval/cases/ runs through the rules, and
 * their false alarms and misses must be exactly the ones in scripts/rule-eval/baseline.json. A new
 * one fails, naming the case and rule; one the baseline lists that no longer happens fails too, so
 * the baseline stays exact and each change to it shows in review. The helpers:
 * rule-eval.baseline-helpers.test.ts.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findDeviations, updatedBaseline } from '../rule-eval/baseline'
import { parseCases } from '../rule-eval/evaluate'
import { ruleEvalBaselineSchema } from '../schemas/rule-eval'
import type { MissedRule } from '../types/rule-eval/score'

const EVAL_DIR = join(process.cwd(), 'scripts/rule-eval')
const CASES_DIR = join(EVAL_DIR, 'cases')
const BASELINE_FILE = join(EVAL_DIR, 'baseline.json')

const UPDATE_HINT =
  'If the rules got better, run `pnpm run rule-eval --update-baseline` and commit baseline.json.'

const FORMAT_HINT = `baseline.json isn't what --update-baseline writes; see the failures above.`

const CASE_FILES = readdirSync(CASES_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))

const readCases = (): unknown[] => CASE_FILES.map((name) => readJson(join(CASES_DIR, name)))

const toKeys = (entries: MissedRule[]): string[] =>
  entries.map(({ caseId, ruleId }) => `${caseId} ${ruleId}`)

/** The keys in `from` that aren't in `other`. */
const getKeysMissingFrom = (from: MissedRule[], other: MissedRule[]): string[] => {
  const otherKeys = new Set(toKeys(other))

  return toKeys(from).filter((key) => !otherKeys.has(key))
}

describe('rule-eval cases', () => {
  it('has the case files', () => {
    expect(CASE_FILES.length).toBeGreaterThan(0)
  })

  it.each(CASE_FILES)('parses %s', (name) => {
    const raw = readJson(join(CASES_DIR, name))

    expect(() => parseCases([raw])).not.toThrow()
  })
})

/** Today's deviations and the baseline's, read inside each test so a bad file fails that test. */
const getBothLists = () => ({
  deviations: findDeviations(parseCases(readCases())),
  baseline: ruleEvalBaselineSchema.parse(readJson(BASELINE_FILE)),
})

describe('rule-eval baseline', () => {
  it.each(['falseAlarms', 'misses'] as const)('has no %s the baseline does not list', (list) => {
    const { deviations, baseline } = getBothLists()
    const added = getKeysMissingFrom(deviations[list], baseline[list])

    expect(added, `New ${list} (case rule), not in baseline.json`).toEqual([])
  })

  it.each(['falseAlarms', 'misses'] as const)('still has every %s the baseline lists', (list) => {
    const { deviations, baseline } = getBothLists()
    const gone = getKeysMissingFrom(baseline[list], deviations[list])

    expect(gone, `${list} in baseline.json that no longer happen. ${UPDATE_HINT}`).toEqual([])
  })

  it('is the file `--update-baseline` writes, one sorted entry per line', () => {
    const text = readFileSync(BASELINE_FILE, 'utf8')

    expect(text, FORMAT_HINT).toBe(updatedBaseline(readCases(), readJson(BASELINE_FILE)))
  })
})
