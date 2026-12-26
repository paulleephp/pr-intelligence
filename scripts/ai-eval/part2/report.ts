// Part 2's numbers from the run exports, as the brief's write-up lists them: accuracy on answered
// findings (not counting unclear) per rule and overall, every confidently wrong answer, the unclear
// rate, refusals and invalid output, consistency of the two ±5 runs, the user's ratings, and
// tokens, cost and time. No network: it reads data/part2-*.jsonl only.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, DATA_FILES_PART2, readJsonl } from '../data-files'
import { oncePerCall } from './calls'
import { promptVersionOf } from './prompt-version'
import { REAL_RISK } from './scorers'
import { type CaseOutput, RATINGS, type RatingRecord, type RunRecord, type Verdict } from './types'

const RUNS = [1, 2, 3, 4, 5]
type RunPair = readonly [number, number]
/** The two ±5 runs compared for consistency. */
const CONSISTENCY_PAIR: RunPair = [1, 3]
/** The ±5 runs on prompts 5 and 6, compared for what the prompt changed. */
const PROMPT_PAIR: RunPair = [3, 4]
/** Run 5 repeats run 4 for a few findings; it comes first, so only its findings are compared. */
const REPEAT_PAIR: RunPair = [5, 4]
/** A verdict that takes a side; unclear, refusals, invalid output and errors don't count. */
const ANSWERS: readonly string[] = ['confirmed', 'likely-harmless', 'worse-than-rule']

type Answered = RunRecord & CaseOutput

const round = (value: number, places: number): number => Number(value.toFixed(places))
const share = (part: number, whole: number): number => (whole === 0 ? 0 : round(part / whole, 3))
const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)
const mean = (values: number[]): number => (values.length === 0 ? 0 : sum(values) / values.length)
const countWhere = (records: RunRecord[], test: (r: RunRecord) => boolean): number =>
  records.filter(test).length
const ref = ({ n, source, ruleId }: RunRecord) => ({ n, source, ruleId })

// Claude Code's own figure for the call, so the report matches the totals the run prints.
const costOf = ({ costUsd }: CaseOutput): number => costUsd

const accuracy = (records: RunRecord[], label: (r: RunRecord) => Verdict) => {
  const answered = records.filter((r) => ANSWERS.includes(r.verdict))
  const right = countWhere(answered, (r) => r.verdict === label(r))
  return { answered: answered.length, accuracy: share(right, answered.length) }
}

const byRule = (records: RunRecord[]) =>
  Object.fromEntries(
    [...new Set(records.map((r) => r.ruleId))].sort().map((rule) => [
      rule,
      accuracy(
        records.filter((r) => r.ruleId === rule),
        (r) => r.label,
      ),
    ]),
  )

const tokensOf = (r: Answered): number =>
  r.inputTokens + r.cacheCreationInputTokens + r.cacheReadInputTokens + r.outputTokens

// One call per PR since S7.2-T19, so per PR and per call are the same; each call counts once.
const usage = (records: RunRecord[]) => {
  const calls = oncePerCall(records)
  return {
    perPr: {
      calls: calls.length,
      averageInputTokens: Math.round(mean(calls.map((r) => r.inputTokens))),
      averageCacheCreationInputTokens: Math.round(
        mean(calls.map((r) => r.cacheCreationInputTokens)),
      ),
      averageCacheReadInputTokens: Math.round(mean(calls.map((r) => r.cacheReadInputTokens))),
      averageOutputTokens: Math.round(mean(calls.map((r) => r.outputTokens))),
      averageTokens: Math.round(mean(calls.map(tokensOf))),
      averageCost: round(mean(calls.map(costOf)), 4),
    },
    totalCost: round(sum(calls.map(costOf)), 2),
    averageMsPerCall: Math.round(mean(calls.map((r) => r.durationMs))),
    maxMsPerCall: Math.max(0, ...calls.map((r) => r.durationMs)),
  }
}

const ratingsOf = (run: number) => {
  const file = DATA_FILES_PART2.ratings(run)
  if (!existsSync(join(DATA_DIR, file))) return undefined
  const ratings = readJsonl<RatingRecord>(file)
  return Object.fromEntries(
    RATINGS.map((rating) => [rating, ratings.filter((r) => r.rating === rating).length]),
  )
}

/** One run's numbers; ratings are the user's counts, when exported. */
export const summarizeRun = (records: RunRecord[], ratings?: Record<string, number>) => ({
  cases: records.length,
  context: records[0]?.context,
  promptVersion: promptVersionOf(records),
  ...accuracy(records, (r) => r.label),
  accuracyByRule: byRule(records),
  unclearRate: share(
    countWhere(records, (r) => r.verdict === 'unclear-from-diff'),
    records.length,
  ),
  refusals: countWhere(records, (r) => r.verdict === 'refusal'),
  invalid: countWhere(records, (r) => r.verdict === 'invalid'),
  errors: countWhere(records, (r) => r.verdict === 'error'),
  confidentlyWrong: records
    .filter((r) => REAL_RISK.includes(r.label) && r.verdict === 'likely-harmless')
    .map(ref),
  ...(ratings && { ratings }),
  usage: usage(records),
})

/**
 * How often two runs give the same verdict, and the cases where they don't. Runs answered by
 * different prompts are flagged: their differences aren't consistency alone.
 */
export const compare = (
  first: RunRecord[],
  second: RunRecord[],
  runs: RunPair = CONSISTENCY_PAIR,
) => {
  const verdicts = new Map(second.map((r) => [r.n, r.verdict]))
  const differ = first.filter((r) => verdicts.get(r.n) !== r.verdict)
  const [firstPrompt, secondPrompt] = [promptVersionOf(first), promptVersionOf(second)]
  const differentPrompts = firstPrompt && secondPrompt && firstPrompt !== secondPrompt
  return {
    runs,
    ...(differentPrompts && { differentPrompts: [firstPrompt, secondPrompt] }),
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
  const [p5, p6] = PROMPT_PAIR.map((run) => runs.get(run))
  const [repeat, original] = REPEAT_PAIR.map((run) => runs.get(run))
  return {
    runs: Object.fromEntries(
      [...runs].map(([run, records]) => [run, summarizeRun(records, ratingsOf(run))]),
    ),
    ...(a && b && { consistency: compare(a, b) }),
    ...(p5 && p6 && { promptChange: compare(p5, p6, PROMPT_PAIR) }),
    ...(repeat && original && { promptRepeat: compare(repeat, original, REPEAT_PAIR) }),
  }
}
