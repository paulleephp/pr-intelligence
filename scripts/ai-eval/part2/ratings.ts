// Reads the user's ratings back from a run's Braintrust experiment, so they reach the Hugging
// Face copy: Braintrust's free plan deletes experiments after 14 days.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { init } from 'braintrust'
import { DATA_DIR, DATA_FILES_PART2, readJson, writeJsonl } from '../data-files'
import { BRAINTRUST_PROJECT } from './constants'
import { ratingOf } from './human-review'
import type { RatingRecord } from './types'

type ExperimentRef = { name: string }

/** Writes data/part2-ratings-run<k>.jsonl: one line per rated case, none for an unrated one. */
export const exportRatings = async (run: number): Promise<void> => {
  // run-cli.mts deletes this file when it writes new answers, until upload-cli.mts logs them.
  if (!existsSync(join(DATA_DIR, DATA_FILES_PART2.experiment(run))))
    throw new Error(`Run node scripts/ai-eval/part2/upload-cli.mts --run ${run} first.`)
  const { name } = readJson<ExperimentRef>(DATA_FILES_PART2.experiment(run))
  const experiment = init({ project: BRAINTRUST_PROJECT, experiment: name, open: true })
  const ratings = new Map<number, RatingRecord>()
  for await (const row of experiment) {
    const record = ratingOf(row)
    if (record) ratings.set(record.n, record)
  }
  const records = [...ratings.values()].sort((a, b) => a.n - b.n)
  writeJsonl(DATA_FILES_PART2.ratings(run), records)
  console.log(
    `${records.length} rated cases: scripts/ai-eval/data/${DATA_FILES_PART2.ratings(run)}`,
  )
}
