// The upload step: logs data/part2-run<k>.jsonl, written by run.ts, as the run's Braintrust
// experiment, one row per case with the scores run.ts worked out. Then it adds the human-review
// score to the project and writes data/part2-run<k>-experiment.json for ratings-cli.mts. Nothing
// is sent to Claude here.
import { init } from 'braintrust'
import { DATA_FILES_PART2, readJsonl, writeJson } from '../data-files'
import { toPrBatches } from './batches'
import { readCases, toEvalCases } from './cases'
import { BRAINTRUST_PROJECT, MODEL } from './constants'
import { ensureHumanReviewScore } from './human-review'
import { readPrFiles } from './other-files'
import { promptVersionOf } from './prompt-version'
import type { RunRecord } from './types'

/** The record's answer as Claude gave it: everything but the case's own fields and scores. */
const outputOf = ({
  n: _n,
  source: _source,
  ruleId: _ruleId,
  context: _context,
  promptVersion: _promptVersion,
  wholePatch: _wholePatch,
  label: _label,
  scores: _scores,
  ...output
}: RunRecord) => output

export const uploadPart2 = async (run: number): Promise<void> => {
  const records = readJsonl<RunRecord>(DATA_FILES_PART2.run(run))
  const context = records[0]?.context
  if (context === undefined) throw new Error(`No answers in ${DATA_FILES_PART2.run(run)}.`)
  // The prompt that answered, not today's: a file from before a prompt change keeps its version.
  const promptVersion = promptVersionOf(records)
  if (!process.env.BRAINTRUST_API_KEY)
    throw new Error('Set BRAINTRUST_API_KEY in your shell first.')
  // The same cases run.ts sent, rebuilt from the frozen set, so each row shows what Claude saw.
  const batches = toPrBatches(toEvalCases(readCases(), context), readPrFiles())
  const cases = new Map(batches.flatMap((b) => b.sent).map((c) => [c.metadata.n, c]))
  // A --limit run has fewer PRs than the set; its name says so, as the run's file doesn't.
  const prs = new Set(records.map((r) => cases.get(r.n)?.metadata.pr)).size
  const limit = prs < batches.length ? prs : undefined
  const experiment = init({
    project: BRAINTRUST_PROJECT,
    experiment: `part2-run${run}-context${context}-prompt${promptVersion}${limit ? `-limit${limit}` : ''}`,
    metadata: {
      model: MODEL,
      context,
      run,
      promptVersion,
      ...(limit && { limit }),
    },
  })
  for (const record of records) {
    const evalCase = cases.get(record.n)
    if (!evalCase) throw new Error(`Case #${record.n} isn't in ${DATA_FILES_PART2.cases}.`)
    const failed = record.verdict === 'error'
    experiment.log({
      input: evalCase.input,
      output: failed ? null : outputOf(record),
      expected: evalCase.expected,
      scores: record.scores,
      metadata: { ...evalCase.metadata, ...(record.wholePatch && { wholePatch: true }) },
      ...(failed && { error: record.explanation }),
    })
  }
  await experiment.flush()
  const summary = await experiment.summarize()
  if (summary.projectId) await ensureHumanReviewScore(summary.projectId)
  writeJson(DATA_FILES_PART2.experiment(run), {
    name: summary.experimentName,
    ...(summary.experimentId && { id: summary.experimentId }),
    ...(summary.experimentUrl && { url: summary.experimentUrl }),
  })
  console.log(`Experiment: ${summary.experimentUrl ?? summary.experimentName}`)
}
