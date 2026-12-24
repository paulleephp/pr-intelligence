// One Part 2 run: prints what would run, then (with --yes) sends each case to `claude -p` as one
// Braintrust experiment, prints the token and cost totals, and exports the answers to
// data/part2-run<k>.jsonl for `hf upload`.
import { Eval } from 'braintrust'
import { DATA_FILES_PART2, writeJson, writeJsonl } from '../data-files'
import { type EvalCase, readCases, toEvalCases } from './cases'
import { assess, CLAUDE_ARGS, messageFor } from './claude'
import { BRAINTRUST_PROJECT, MAX_CONCURRENCY, MODEL, RUN_CONTEXT } from './constants'
import { ensureHumanReviewScore } from './human-review'
import { EVAL_PROMPT_VERSION } from './prompt'
import { appliedScores, SCORERS } from './scorers'
import type { CaseExpected, CaseInput, CaseMetadata, CaseOutput, RunRecord } from './types'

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

type Result = {
  input: CaseInput
  expected: CaseExpected
  metadata: CaseMetadata
  output: CaseOutput | undefined
  error: unknown
  scores: Record<string, number | null>
}

const toRecord = ({ input, expected, metadata, output, error, scores }: Result): RunRecord => ({
  n: metadata.n,
  source: metadata.source,
  ruleId: input.ruleId,
  context: metadata.context,
  label: expected.label,
  labelSnippetOnly: expected.labelSnippetOnly,
  ...(output ?? { verdict: 'error' as const, explanation: String(error) }),
  scores: appliedScores(scores),
})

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
  if (!process.env.BRAINTRUST_API_KEY)
    throw new Error('Set BRAINTRUST_API_KEY in your shell first.')
  const { summary, results } = await Eval(BRAINTRUST_PROJECT, {
    experimentName: `part2-run${run}-context${context}-prompt${EVAL_PROMPT_VERSION}${limit ? `-limit${limit}` : ''}`,
    data: cases,
    task: (input: CaseInput) => assess(input, context),
    scores: SCORERS,
    metadata: {
      model: MODEL,
      context,
      run,
      promptVersion: EVAL_PROMPT_VERSION,
      ...(limit && { limit }),
    },
    maxConcurrency: MAX_CONCURRENCY,
  })
  if (summary.projectId) await ensureHumanReviewScore(summary.projectId)
  const records = (results as Result[]).map(toRecord).sort((a, b) => a.n - b.n)
  writeJsonl(DATA_FILES_PART2.run(run), records)
  writeJson(DATA_FILES_PART2.experiment(run), {
    name: summary.experimentName,
    ...(summary.experimentId && { id: summary.experimentId }),
    ...(summary.experimentUrl && { url: summary.experimentUrl }),
  })
  console.log(`Experiment: ${summary.experimentUrl ?? summary.experimentName}`)
  console.log(`Answers: scripts/ai-eval/data/${DATA_FILES_PART2.run(run)}`)
  printTotals(records)
}
