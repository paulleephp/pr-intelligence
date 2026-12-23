// One Part 2 run: prints the expected cost, then (with --yes) sends each case to Claude as one
// Braintrust experiment and exports the answers to data/part2-run<k>.jsonl for `hf upload`.
import { Eval } from 'braintrust'
import { DATA_FILES_PART2, writeJson, writeJsonl } from '../data-files'
import { type EvalCase, readCases, toEvalCases } from './cases'
import { assess, createClient, requestFor } from './claude'
import {
  BRAINTRUST_PROJECT,
  MAX_CONCURRENCY,
  MODEL,
  OUTPUT_TOKENS_PER_CASE,
  PRICE_PER_MILLION,
  RUN_CONTEXT,
} from './constants'
import { ensureHumanReviewScore } from './human-review'
import { EVAL_PROMPT_VERSION } from './prompt'
import { SCORERS } from './scorers'
import type { CaseExpected, CaseInput, CaseMetadata, CaseOutput, RunRecord } from './types'

const dollars = (tokens: number, price: number): number => (tokens / 1_000_000) * price

const printEstimate = async (cases: EvalCase[], context: number): Promise<void> => {
  const client = createClient()
  let inputTokens = 0
  for (const { input } of cases) {
    inputTokens += (await client.messages.countTokens(requestFor(input, context))).input_tokens
  }
  const outputTokens = cases.length * OUTPUT_TOKENS_PER_CASE
  const cost =
    dollars(inputTokens, PRICE_PER_MILLION.input) + dollars(outputTokens, PRICE_PER_MILLION.output)
  console.log(
    `${cases.length} cases at ±${context} on ${MODEL}: ${inputTokens} input tokens (counted), ` +
      `about ${outputTokens} output tokens (guessed). Expected cost: about $${cost.toFixed(2)}.`,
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

// Scores that don't apply (null) are left out, as are keys with nothing in them.
const appliedScores = (scores: Record<string, number | null>): Record<string, number> =>
  Object.fromEntries(
    Object.entries(scores).filter((entry): entry is [string, number] => entry[1] !== null),
  )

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

export const runPart2 = async (run: number, confirmed: boolean): Promise<void> => {
  const context = RUN_CONTEXT[run]
  if (!context) throw new Error('Pass --run 1, 2 or 3 (±5, ±15, ±5 again).')
  // Cut and secret-check every snippet, title and description before anything is sent.
  const cases = toEvalCases(readCases(), context)
  await printEstimate(cases, context)
  if (!confirmed) {
    console.log(
      'No answers were asked for: only the free token count was sent. Run again with --yes to start the run.',
    )
    return
  }
  if (!process.env.BRAINTRUST_API_KEY)
    throw new Error('Set BRAINTRUST_API_KEY in your shell first.')
  const client = createClient()
  const { summary, results } = await Eval(BRAINTRUST_PROJECT, {
    experimentName: `part2-run${run}-context${context}-prompt${EVAL_PROMPT_VERSION}`,
    data: cases,
    task: (input: CaseInput) => assess(client, input, context),
    scores: SCORERS,
    metadata: { model: MODEL, context, run, promptVersion: EVAL_PROMPT_VERSION },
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
}
