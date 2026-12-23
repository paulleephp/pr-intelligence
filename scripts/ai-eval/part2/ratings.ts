// Reads the user's ratings back from a run's Braintrust experiment, so they reach the Hugging
// Face copy: Braintrust's free plan deletes experiments after 14 days.
import { init } from 'braintrust'
import { DATA_FILES_PART2, readJson, writeJsonl } from '../data-files'
import { BRAINTRUST_PROJECT } from './constants'
import { HUMAN_REVIEW_CATEGORIES, HUMAN_REVIEW_SCORE } from './human-review'
import type { RatingRecord } from './types'

type ExperimentRef = { name: string }

/** Writes data/part2-ratings-run<k>.jsonl: one line per rated case, none for an unrated one. */
export const exportRatings = async (run: number): Promise<void> => {
  const { name } = readJson<ExperimentRef>(DATA_FILES_PART2.experiment(run))
  const experiment = init({ project: BRAINTRUST_PROJECT, experiment: name, open: true })
  const ratings = new Map<number, RatingRecord>()
  for await (const row of experiment) {
    // Only each case's top-level row has its metadata; the task and scorer rows below it don't.
    const n = (row.metadata as { n?: number } | undefined)?.n
    const value = row.scores?.[HUMAN_REVIEW_SCORE]
    if (row.span_parents?.length || n === undefined || value === undefined || value === null)
      continue
    const rating = HUMAN_REVIEW_CATEGORIES.find((category) => category.value === value)?.name
    if (rating) ratings.set(n, { n, rating })
  }
  const records = [...ratings.values()].sort((a, b) => a.n - b.n)
  writeJsonl(DATA_FILES_PART2.ratings(run), records)
  console.log(
    `${records.length} rated cases: scripts/ai-eval/data/${DATA_FILES_PART2.ratings(run)}`,
  )
}
