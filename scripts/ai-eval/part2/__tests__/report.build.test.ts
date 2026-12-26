/**
 * scripts/ai-eval/part2/report.ts buildReport (S7.2-T16): a run's ratings file is counted at all
 * four levels, zeros included; runs 3 and 4 (prompts 5 and 6) are compared once both exist, and
 * run 5 with run 4. The data files are faked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildReport } from '../report'

const { existsSync, readJsonl } = vi.hoisted(() => ({ existsSync: vi.fn(), readJsonl: vi.fn() }))
vi.mock('node:fs', () => ({ existsSync }))
vi.mock('../../data-files', () => ({
  DATA_DIR: '/data',
  DATA_FILES_PART2: {
    run: (run: number) => `part2-run${run}.jsonl`,
    ratings: (run: number) => `part2-ratings-run${run}.jsonl`,
  },
  readJsonl,
}))

const FILES: Record<string, unknown[]> = {
  'part2-run1.jsonl': [],
  'part2-ratings-run1.jsonl': [
    { n: 1, rating: 'useful' },
    { n: 2, rating: 'partly-useful' },
    { n: 3, rating: 'partly-useful' },
    { n: 4, rating: 'obvious' },
  ],
}

beforeEach(() => {
  existsSync.mockImplementation((path: string) => path.replace('/data/', '') in FILES)
  readJsonl.mockImplementation((file: string) => FILES[file])
})

describe('buildReport', () => {
  it('counts each of the four rating levels for a run', () => {
    expect(buildReport().runs[1].ratings).toEqual({
      useful: 1,
      'partly-useful': 2,
      obvious: 1,
      wrong: 0,
    })
  })

  it('leaves ratings out for a run without a ratings file', () => {
    existsSync.mockImplementation((path: string) => path === '/data/part2-run1.jsonl')

    expect(buildReport().runs[1]).not.toHaveProperty('ratings')
  })

  it('compares runs 3 and 4 as the prompt change, flagged as different prompts', () => {
    const record = { n: 1, ruleId: 'R016', verdict: 'confirmed', label: 'confirmed' }
    FILES['part2-run3.jsonl'] = [record]
    FILES['part2-run4.jsonl'] = [{ ...record, verdict: 'unclear-from-diff', promptVersion: '6' }]

    const { promptChange } = buildReport()

    delete FILES['part2-run3.jsonl']
    delete FILES['part2-run4.jsonl']
    expect(promptChange).toMatchObject({
      runs: [3, 4],
      differentPrompts: ['5', '6'],
      sameVerdict: 0,
    })
  })

  it('compares run 5 with run 4 for run 5 findings only', () => {
    const record = { n: 1, ruleId: 'R002', verdict: 'unclear-from-diff', label: 'likely-harmless' }
    FILES['part2-run4.jsonl'] = [record, { ...record, n: 2 }]
    FILES['part2-run5.jsonl'] = [record]

    const { promptRepeat } = buildReport()

    delete FILES['part2-run4.jsonl']
    delete FILES['part2-run5.jsonl']
    expect(promptRepeat).toEqual({ runs: [5, 4], sameVerdict: 1, differ: [] })
  })

  it('leaves the prompt change out until run 4 exists', () => {
    expect(buildReport()).not.toHaveProperty('promptChange')
  })
})
