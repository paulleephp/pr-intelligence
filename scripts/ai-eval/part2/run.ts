// One Part 2 run, the ask step: prints what would run, then (with --yes) sends each case to
// `claude -p`, scores the answers here with the same scorers Braintrust shows, prints the token
// and cost totals, and writes data/part2-run<k>.jsonl. No Braintrust: upload-cli.mts logs the
// file as the run's experiment afterwards.
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, DATA_FILES_PART2, writeJsonl } from '../data-files'
import { type EvalCase, readCases, toEvalCases } from './cases'
import { assess, CLAUDE_ARGS, messageFor } from './claude'
import { MAX_CONCURRENCY, MODEL, RUN_CONTEXT } from './constants'
import { appliedScores, SCORERS } from './scorers'
import type { CaseOutput, RunRecord } from './types'

// The empty --tools value shows as "" so the printed command reads as typed.
const commandLine = (): string =>
  ['claude', ...CLAUDE_ARGS.map((arg) => (/^[\w.-]+$/.test(arg) ? arg : JSON.stringify(arg)))].join(
    ' ',
  )

const printPlan = (cases: EvalCase[], context: number): void => {
  console.log(
    `${cases.length} cases at ±${context} on ${MODEL}, one call each, on your Claude plan:`,
  )
  console.log(`  ${commandLine()} < (system text + case)`)
  for (const { input, metadata } of cases) {
    const chars = messageFor(input, context).length
    console.log(`  #${metadata.n} ${input.ruleId} ${input.filename} (${chars} characters)`)
  }
}

const TOTAL_KEYS = [
  ['inputTokens', 'Input tokens'],
  ['cacheCreationInputTokens', 'Cache write tokens'],
  ['cacheReadInputTokens', 'Cache read tokens'],
  ['outputTokens', 'Output tokens'],
] as const

const printTotals = (records: RunRecord[]): void => {
  const answered = records.filter((r): r is RunRecord & CaseOutput => 'servedBy' in r)
  const total = (pick: (r: CaseOutput) => number): number =>
    answered.reduce((sum, r) => sum + pick(r), 0)
  console.log(
    `\nTotals for ${answered.length} of ${records.length} cases (failed calls have none):`,
  )
  for (const [key, label] of TOTAL_KEYS)
    console.log(
      `  ${label.padEnd(20)}${total((r) => r[key])
        .toLocaleString('en-US')
        .padStart(12)}`,
    )
  console.log(
    `  ${'Cost (total_cost_usd)'.padEnd(20)}${`$${total((r) => r.costUsd).toFixed(4)}`.padStart(12)}`,
  )
}

/** Scores one answer as Braintrust's scorers would; a failed call has no answer, so no scores. */
const scoreOf = (output: CaseOutput, { expected }: EvalCase): Record<string, number> =>
  appliedScores(
    Object.fromEntries(
      SCORERS.map((scorer) => scorer({ output, expected })).map((s) => [s.name, s.score]),
    ),
  )

/** Asks Claude about one case and turns the answer, or the failure, into its export line. */
const askCase = async (evalCase: EvalCase, context: number): Promise<RunRecord> => {
  const { input, expected, metadata } = evalCase
  const base = {
    n: metadata.n,
    source: metadata.source,
    ruleId: input.ruleId,
    context: metadata.context,
    label: expected.label,
    labelSnippetOnly: expected.labelSnippetOnly,
  }
  try {
    const output = await assess(input, context)
    console.log(`  #${metadata.n} ${output.verdict}`)
    return { ...base, ...output, scores: scoreOf(output, evalCase) }
  } catch (error) {
    console.log(`  #${metadata.n} error`)
    return { ...base, verdict: 'error', explanation: String(error), scores: {} }
  }
}

/** Runs every case with at most MAX_CONCURRENCY calls at once. */
const askAll = async (cases: EvalCase[], context: number): Promise<RunRecord[]> => {
  const records: RunRecord[] = []
  const queue = [...cases]
  const worker = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift())
      records.push(await askCase(next, context))
  }
  await Promise.all(Array.from({ length: Math.min(MAX_CONCURRENCY, cases.length) }, worker))
  return records.sort((a, b) => a.n - b.n)
}

export const runPart2 = async (run: number, confirmed: boolean, limit?: number): Promise<void> => {
  const context = RUN_CONTEXT[run]
  if (!context) throw new Error('Pass --run 1, 2 or 3 (±5, ±15, ±5 again).')
  if (limit !== undefined && !(Number.isInteger(limit) && limit > 0))
    throw new Error('Pass --limit as a whole number above 0.')
  // Cut and secret-check every snippet, title and description before anything is sent.
  const cases = toEvalCases(readCases(), context).slice(0, limit)
  printPlan(cases, context)
  if (!confirmed) {
    console.log('Nothing was sent. Run again with --yes to start the run.')
    return
  }
  console.log('\nAnswers:')
  const records = await askAll(cases, context)
  writeJsonl(DATA_FILES_PART2.run(run), records)
  // The previous upload's experiment holds the old answers; ratings-cli.mts must not read it.
  rmSync(join(DATA_DIR, DATA_FILES_PART2.experiment(run)), { force: true })
  console.log(`\nWritten: scripts/ai-eval/data/${DATA_FILES_PART2.run(run)}`)
  printTotals(records)
  console.log(`Next: node scripts/ai-eval/part2/upload-cli.mts --run ${run}`)
}
