/**
 * scripts/ai-eval/part2/human-review.ts (S7.2-T16): ensureHumanReviewScore sets the four rating
 * levels with a PUT, which replaces a project's older three-level score. fetch is faked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ensureHumanReviewScore, HUMAN_REVIEW_CATEGORIES } from '../human-review'

const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('BRAINTRUST_API_KEY', 'test-key')
  fetchMock.mockReset().mockResolvedValue({ ok: true, status: 200 })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('HUMAN_REVIEW_CATEGORIES', () => {
  it('has four levels, from useful down to wrong', () => {
    expect(HUMAN_REVIEW_CATEGORIES).toEqual([
      { name: 'useful', value: 1 },
      { name: 'partly-useful', value: 0.67 },
      { name: 'obvious', value: 0.33 },
      { name: 'wrong', value: 0 },
    ])
  })
})

describe('ensureHumanReviewScore', () => {
  it('PUTs the categorical rating score with the four levels to the project', async () => {
    await ensureHumanReviewScore('project-1')

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.braintrust.dev/v1/project_score')
    expect(init.method).toBe('PUT')
    expect(init.headers).toEqual({
      Authorization: 'Bearer test-key',
      'Content-Type': 'application/json',
    })
    expect(JSON.parse(init.body)).toEqual({
      project_id: 'project-1',
      name: 'rating',
      score_type: 'categorical',
      description: expect.stringContaining('partly useful'),
      categories: HUMAN_REVIEW_CATEGORIES,
    })
  })

  it('throws with the status when Braintrust refuses', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 403 })

    await expect(ensureHumanReviewScore('project-1')).rejects.toThrow(
      `Braintrust didn't set the "rating" score: 403`,
    )
  })
})
