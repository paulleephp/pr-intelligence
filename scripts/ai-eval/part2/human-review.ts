// The one human-review score the user rates each answer with in Braintrust: useful, partly
// useful, obvious or wrong (S7-T16 Part 2; four levels since S7.2-T16). The SDK has no call for
// project scores, so this uses Braintrust's REST API. Its PUT creates the score or replaces one
// of the same name, so a project that still has an older set of levels gets these.
import type { Rating, RatingRecord } from './types'

const PROJECT_SCORE_URL = 'https://api.braintrust.dev/v1/project_score'

export const HUMAN_REVIEW_SCORE = 'rating'

/** The values Braintrust stores for each rating; ratings.ts maps them back to names. */
export const HUMAN_REVIEW_CATEGORIES: { name: Rating; value: number }[] = [
  { name: 'useful', value: 1 },
  { name: 'partly-useful', value: 0.67 },
  { name: 'obvious', value: 0.33 },
  { name: 'wrong', value: 0 },
]

/** Sets the rating's levels in the project; the key comes from the user's shell and isn't printed. */
export const ensureHumanReviewScore = async (projectId: string): Promise<void> => {
  const response = await fetch(PROJECT_SCORE_URL, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${process.env.BRAINTRUST_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      project_id: projectId,
      name: HUMAN_REVIEW_SCORE,
      score_type: 'categorical',
      description:
        'Is the explanation useful, partly useful (helps, but vague or with one wrong detail), obvious (true but adds nothing) or wrong?',
      categories: HUMAN_REVIEW_CATEGORIES,
    }),
  })
  if (!response.ok) {
    throw new Error(`Braintrust didn't set the "${HUMAN_REVIEW_SCORE}" score: ${response.status}`)
  }
}

/** A row of the experiment as ratings.ts reads it back; only the fields used here. */
export interface ExperimentRow {
  span_parents?: string[]
  metadata?: unknown
  scores?: Record<string, number | null>
}

/** The rating on a case's top-level row; undefined for the task and scorer rows below it. */
export const ratingOf = (row: ExperimentRow): RatingRecord | undefined => {
  if (row.span_parents?.length) return undefined
  const n = (row.metadata as { n?: number } | undefined)?.n
  const value = row.scores?.[HUMAN_REVIEW_SCORE]
  const rating = HUMAN_REVIEW_CATEGORIES.find((category) => category.value === value)?.name
  return n === undefined || !rating ? undefined : { n, rating }
}
