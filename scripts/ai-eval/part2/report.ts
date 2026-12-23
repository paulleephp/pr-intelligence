// Part 2's numbers from the run exports: accuracy against both labels, every confidently wrong
// answer, the unclear rate at ±5 and ±15, refusals and invalid output, and how often the two ±5
// runs agree. No network: it reads data/part2-run<k>.jsonl only.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, DATA_FILES_PART2, readJsonl } from '../data-files'
import { MODEL } from './constants'
import { REAL_RISK } from './scorers'
import type { RunRecord } from './types'

const RUNS = [1, 2, 3]
/** The two ±5 runs compared for consistency. */
const CONSISTENCY_PAIR = [1, 3] as const

type CaseRef = { n: number; source: string; ruleId: string }

const ref = ({ n, source, ruleId }: RunRecord): CaseRef => ({ n, source, ruleId })

const share = (part: number, whole: number): number =>
  whole === 0 ? 0 : Math.round((part / whole) * 1000) / 1000

const countWhere = (records: RunRecord[], test: (r: RunRecord) => boolean): number =>
  records.filter(test).length

const summarizeRun = (records: RunRecord[]) => ({
  cases: records.length,
  context: records[0]?.context,
  accuracy: share(
    countWhere(records, (r) => r.verdict === r.label),
    records.length,
  ),
  accuracySnippetOnly: share(
    countWhere(records, (r) => r.verdict === r.labelSnippetOnly),
    records.length,
  ),
  unclearRate: share(
    countWhere(records, (r) => r.verdict === 'unclear-from-diff'),
    records.length,
  ),
  refusals: countWhere(records, (r) => r.verdict === 'refusal'),
  invalid: countWhere(records, (r) => r.verdict === 'invalid'),
  errors: countWhere(records, (r) => r.verdict === 'error'),
  fallbacks: countWhere(records, (r) => r.servedBy !== MODEL),
  confidentlyWrong: records
    .filter((r) => REAL_RISK.includes(r.label) && r.verdict === 'likely-harmless')
    .map(ref),
})

const compare = (first: RunRecord[], second: RunRecord[]) => {
  const verdicts = new Map(second.map((r) => [r.n, r.verdict]))
  const differ = first.filter((r) => verdicts.get(r.n) !== r.verdict)
  return {
    runs: CONSISTENCY_PAIR,
    sameVerdict: share(first.length - differ.length, first.length),
    differ: differ.map((r) => ({ ...ref(r), first: r.verdict, second: verdicts.get(r.n) })),
  }
}

/** The report for whichever runs have been exported so far. */
export const buildReport = () => {
  const runs = new Map(
    RUNS.filter((run) => existsSync(join(DATA_DIR, DATA_FILES_PART2.run(run)))).map((run) => [
      run,
      readJsonl<RunRecord>(DATA_FILES_PART2.run(run)),
    ]),
  )
  const [a, b] = CONSISTENCY_PAIR.map((run) => runs.get(run))
  return {
    runs: Object.fromEntries([...runs].map(([run, records]) => [run, summarizeRun(records)])),
    ...(a && b && { consistency: compare(a, b) }),
  }
}
