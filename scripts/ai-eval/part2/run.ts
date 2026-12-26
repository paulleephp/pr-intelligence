// One Part 2 run, the ask step: prints what would run, then (with --yes) sends each PR's findings
// to `claude -p` in one call (S7.2-T19), scores each answer here with the same scorers Braintrust
// shows, prints the token and cost totals, and writes data/part2-run<k>.jsonl, one line per sent
// case. No Braintrust: upload-cli.mts logs the file as the run's experiment afterwards.
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, DATA_FILES_PART2, writeJsonl } from '../data-files'
import { type PrBatch, toPrBatches } from './batches'
import { oncePerCall } from './calls'
import { type EvalCase, readCases, toEvalCases } from './cases'
import { assess, CLAUDE_ARGS, messageFor } from './claude'
import { MAX_CONCURRENCY, MODEL, RUN_CONTEXT } from './constants'
import { readPrFiles } from './other-files'
import { EVAL_PROMPT_VERSION } from './prompt'
import { checkSamePrompt } from './prompt-version'
import { appliedScores, SCORERS } from './scorers'
import { checkSelection, mergeRecords, readRunRecords, select, selectCases } from './selection'
import type { CaseOutput, RunRecord } from './types'

// The empty --tools value shows as "" so the printed command reads as typed.
const commandLine = (): string =>
  ['claude', ...CLAUDE_ARGS.map((arg) => (/^[\w.-]+$/.test(arg) ? arg : JSON.stringify(arg)))].join(
    ' ',
  )

const ids = (cases: EvalCase[]): string => cases.map((c) => `#${c.id}`).join(' ')

const printPlan = (batches: PrBatch[], context: number): void => {
  const sent = batches.reduce((count, batch) => count + batch.sent.length, 0)
  console.log(
    `${batches.length} PRs, ${sent} findings at ±${context} on ${MODEL}, one call per PR, on your Claude plan:`,
  )
  console.log(`  ${commandLine()} < (system text + PR as JSON)`)
  for (const batch of batches) {
    const chars = messageFor(batch.request, context).length
    const kind = batch.wholePatch ? 'whole patch' : 'snippets'
    console.log(`  ${batch.source}: ${ids(batch.sent)} (${kind}, ${chars} characters)`)
    if (batch.omitted.length > 0) console.log(`    left out by the cap: ${ids(batch.omitted)}`)
  }
}

const TOTAL_KEYS = [
  ['inputTokens', 'Input tokens'],
  ['cacheCreationInputTokens', 'Cache write tokens'],
  ['cacheReadInputTokens', 'Cache read tokens'],
  ['outputTokens', 'Output tokens'],
] as const

const printTotals = (records: RunRecord[], calls: number): void => {
  const answered = oncePerCall(records)
  const total = (pick: (r: CaseOutput) => number): number =>
    answered.reduce((sum, r) => sum + pick(r), 0)
  console.log(`\nTotals for ${answered.length} of ${calls} calls (failed calls have none):`)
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

const baseOf = ({ expected, metadata }: EvalCase, batch: PrBatch) => ({
  n: metadata.n,
  source: metadata.source,
  ruleId: metadata.ruleId,
  context: metadata.context,
  promptVersion: EVAL_PROMPT_VERSION,
  ...(batch.wholePatch && { wholePatch: true as const }),
  label: expected.label,
})

/** Asks Claude about one PR and turns each sent case's answer, or the failure, into its line. */
const askBatch = async (batch: PrBatch, context: number): Promise<RunRecord[]> => {
  try {
    const { usage, answers } = await assess(batch, context)
    return batch.sent.map((evalCase) => {
      const output: CaseOutput = { ...answers[evalCase.id], ...usage }
      console.log(`  #${evalCase.id} ${output.verdict}`)
      return { ...baseOf(evalCase, batch), ...output, scores: scoreOf(output, evalCase) }
    })
  } catch (error) {
    console.log(`  ${ids(batch.sent)} error`)
    return batch.sent.map((evalCase) => ({
      ...baseOf(evalCase, batch),
      verdict: 'error',
      explanation: String(error),
      scores: {},
    }))
  }
}

/** Runs every PR with at most MAX_CONCURRENCY calls at once. */
const askAll = async (batches: PrBatch[], context: number): Promise<RunRecord[]> => {
  const records: RunRecord[] = []
  const queue = [...batches]
  const worker = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift())
      records.push(...(await askBatch(next, context)))
  }
  await Promise.all(Array.from({ length: Math.min(MAX_CONCURRENCY, batches.length) }, worker))
  return records.sort((a, b) => a.n - b.n)
}

/**
 * `skip` leaves out the first PRs and `limit` runs at most that many after them; `cases` runs only
 * the PRs holding those findings.
 */
export const runPart2 = async (
  run: number,
  confirmed: boolean,
  limit?: number,
  skip?: number,
  cases?: number[],
): Promise<void> => {
  const context = RUN_CONTEXT[run]
  if (!context) throw new Error('Pass --run 1 to 5 (±5, ±15, ±5 again, then ±5 on prompt 6 twice).')
  checkSelection(limit, skip, cases)
  // Cut and secret-check every snippet, title and description before anything is sent.
  const all = toPrBatches(toEvalCases(readCases(), context), readPrFiles())
  const batches = cases ? selectCases(all, cases) : select(all, limit, skip)
  const earlier = skip === undefined ? [] : readRunRecords(run)
  checkSamePrompt(earlier)
  printPlan(batches, context)
  if (!confirmed) {
    console.log('Nothing was sent. Run again with --yes to start the run.')
    return
  }
  console.log('\nAnswers:')
  const records = await askAll(batches, context)
  // With --skip, the file keeps the earlier PRs' lines.
  const kept = skip === undefined ? records : mergeRecords(earlier, records)
  writeJsonl(DATA_FILES_PART2.run(run), kept)
  // The previous upload's experiment holds the old answers; ratings-cli.mts must not read it.
  rmSync(join(DATA_DIR, DATA_FILES_PART2.experiment(run)), { force: true })
  console.log(`\nWritten: scripts/ai-eval/data/${DATA_FILES_PART2.run(run)}`)
  printTotals(records, batches.length)
  console.log(`Next: node scripts/ai-eval/part2/upload-cli.mts --run ${run}`)
}
