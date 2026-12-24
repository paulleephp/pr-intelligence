/**
 * scripts/ai-eval/part2/ratings.ts (S7.2-T13): exportRatings needs the experiment file that
 * upload-cli.mts writes and run-cli.mts deletes when it writes new answers.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportRatings } from '../ratings'

const { existsSync, init, readJson } = vi.hoisted(() => ({
  existsSync: vi.fn(),
  init: vi.fn(),
  readJson: vi.fn(),
}))
vi.mock('node:fs', () => ({ existsSync }))
vi.mock('braintrust', () => ({ init }))
vi.mock('../../data-files', () => ({
  DATA_DIR: '/data',
  DATA_FILES_PART2: {
    experiment: (run: number) => `part2-run${run}-experiment.json`,
    ratings: (run: number) => `part2-ratings-run${run}.jsonl`,
  },
  readJson,
  writeJsonl: vi.fn(),
}))

beforeEach(() => {
  vi.resetAllMocks()
})

describe('exportRatings', () => {
  it('asks for the upload first when the experiment file is missing, and reads nothing', async () => {
    existsSync.mockReturnValue(false)

    await expect(exportRatings(2)).rejects.toThrow(
      'Run node scripts/ai-eval/part2/upload-cli.mts --run 2 first.',
    )
    expect(existsSync).toHaveBeenCalledWith('/data/part2-run2-experiment.json')
    expect(readJson).not.toHaveBeenCalled()
    expect(init).not.toHaveBeenCalled()
  })

  it("opens the experiment the file names when it's there", async () => {
    existsSync.mockReturnValue(true)
    readJson.mockReturnValue({ name: 'part2-run2-context15-prompt1' })
    init.mockReturnValue({ [Symbol.asyncIterator]: async function* () {} })
    vi.spyOn(console, 'log').mockImplementation(() => {})

    await exportRatings(2)

    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({ experiment: 'part2-run2-context15-prompt1', open: true }),
    )
  })
})
