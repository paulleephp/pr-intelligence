// The one human-review score the user rates each answer with in Braintrust: useful, obvious or
// wrong (S7-T16 Part 2). The SDK has no call for project scores, so this uses Braintrust's
// REST API, which returns the existing score unchanged if the project already has one by that name.
import type { Rating } from './types'

const PROJECT_SCORE_URL = 'https://api.braintrust.dev/v1/project_score'

export const HUMAN_REVIEW_SCORE = 'rating'

/** The values Braintrust stores for each rating; ratings.ts maps them back to names. */
export const HUMAN_REVIEW_CATEGORIES: { name: Rating; value: number }[] = [
  { name: 'useful', value: 1 },
  { name: 'obvious', value: 0.5 },
  { name: 'wrong', value: 0 },
]

/** Adds the rating to the project once; the key comes from the user's shell and isn't printed. */
export const ensureHumanReviewScore = async (projectId: string): Promise<void> => {
  const response = await fetch(PROJECT_SCORE_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.BRAINTRUST_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      project_id: projectId,
      name: HUMAN_REVIEW_SCORE,
      score_type: 'categorical',
      description: 'Is the explanation useful, obvious (true but adds nothing) or wrong?',
      categories: HUMAN_REVIEW_CATEGORIES,
    }),
  })
  if (!response.ok) {
    throw new Error(`Braintrust didn't add the "${HUMAN_REVIEW_SCORE}" score: ${response.status}`)
  }
}
