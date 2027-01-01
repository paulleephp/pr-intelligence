/**
 * GET /api/pr/analysis response: prAnalysisResponseSchema (lib/schemas/pr-analysis.ts), which
 * app/components/_lib/api.ts validates the response with. Rules carried over from the old
 * hand-written guards (lib/api-guards.ts, replaced 2026-11-23) are marked "(guard rule)". How a
 * failed parse reaches the UI is in api.test.ts. The analysis, filesToReview and aggregate fields:
 * schemas.pr-analysis.analysis.test.ts.
 */
import { describe, expect, it, vi } from 'vitest'
import { buildAnalysis } from '@/app/components/__tests__/report-fixtures'
import { getFullPRAnalysis } from '@/lib/github/pr-metadata/get'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'
import { ANALYSIS_FILES } from './fixtures/pr-analysis'

const { mockOctokit, serveFiles } = await vi.hoisted(() => import('./mocks/octokit'))

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

const BAD_COUNTS = [
  ['negative', -1],
  ['fractional', 1.5],
  ['a string', '3'],
  ['missing', undefined],
] as const

/**
 * Arrays that are empty everywhere in a value (paths without indexes). A field the schema drops
 * from their items would go unseen, so the round-trip test needs this to be [].
 */
const alwaysEmptyArrays = (value: unknown) => {
  const filled = new Map<string, boolean>()
  const walk = (v: unknown, path: string) => {
    if (Array.isArray(v)) {
      filled.set(path, filled.get(path) || v.length > 0)
      for (const item of v) walk(item, `${path}[]`)
    } else if (v && typeof v === 'object') {
      for (const [key, item] of Object.entries(v)) walk(item, `${path}.${key}`)
    }
  }
  walk(value, '')
  return [...filled].filter(([, isFilled]) => !isFilled).map(([path]) => path)
}

describe('prAnalysisResponseSchema', () => {
  /** Real engine output for ANALYSIS_FILES. */
  const response = () => buildAnalysis(ANALYSIS_FILES)
  const withChangedFile = (overrides: object) => {
    const r = response()
    return { ...r, changedFiles: [{ ...r.changedFiles[0], ...overrides }] }
  }
  const withSummary = (overrides: object) => {
    const r = response()
    return { ...r, prChangeSummary: { ...r.prChangeSummary, ...overrides } }
  }

  it('accepts a real engine-produced response with findings and unscanned files', () => {
    const r = response()

    expect(r.analysis.aggregate.totalFindings).toBeGreaterThan(0)
    expect(r.analysis.unscannedFiles.map((f) => f.reason).sort()).toEqual([
      'binary',
      'no-patch',
      'no-patch',
      'not-js-ts',
    ])
    expect(r.analysis.filesToReview).toEqual([
      { filename: 'src/__tests__/a.test.ts', kind: 'tests' },
      { filename: 'db/migrations/002.sql', kind: 'migration', change: 'modified' },
      { filename: 'scripts/deploy.sh', kind: 'script', likelyPermissionChange: true },
    ])
    expect(prAnalysisResponseSchema.safeParse(r).success).toBe(true)
  })

  // app/components/_lib/api.ts hands the UI parsed.data, and z.object drops keys it doesn't define:
  // a field added to the route's output but not to the schema would never reach the UI. The input
  // is exactly what the route sends: getFullPRAnalysis over ANALYSIS_FILES, with only Octokit
  // mocked.
  it('passes every field of a real /api/pr/analysis response through unchanged', async () => {
    serveFiles(ANALYSIS_FILES)
    const real = await getFullPRAnalysis('owner', 'repo', 1)

    expect(alwaysEmptyArrays(real)).toEqual([])
    expect(prAnalysisResponseSchema.parse(real)).toEqual(real)
  })

  it('accepts the response for a PR with no changed files', () => {
    expect(prAnalysisResponseSchema.safeParse(buildAnalysis([])).success).toBe(true)
  })

  it.each([
    ['null (guard rule)', null],
    ['a missing analysis (guard rule)', { ...response(), analysis: undefined }],
    ['changedFiles that is not an array (guard rule)', { ...response(), changedFiles: {} }],
  ])('rejects %s', (_, value) => {
    expect(prAnalysisResponseSchema.safeParse(value).success).toBe(false)
  })

  describe('changedFiles', () => {
    it.each([
      ['a missing filename (guard rule)', { filename: undefined }],
      ['a missing status (guard rule)', { status: undefined }],
      ['an unknown status', { status: 'moved' }],
    ])('rejects a file with %s', (_, overrides) => {
      expect(prAnalysisResponseSchema.safeParse(withChangedFile(overrides)).success).toBe(false)
    })

    // S7.2-T6: the response carries no diffs, so a stray patch is dropped, not passed on.
    it('drops a patch from a changed file', () => {
      const [file] = prAnalysisResponseSchema.parse(withChangedFile({ patch: '+a' })).changedFiles

      expect(file).not.toHaveProperty('patch')
    })

    it("accepts GitHub's 'unchanged' status", () => {
      expect(
        prAnalysisResponseSchema.safeParse(withChangedFile({ status: 'unchanged' })).success,
      ).toBe(true)
    })

    it.each(
      ['additions', 'deletions'].flatMap((field) =>
        BAD_COUNTS.map(([label, value]) => [field, label, value] as const),
      ),
    )('rejects %s that is %s (guard rule)', (field, _, value) => {
      expect(prAnalysisResponseSchema.safeParse(withChangedFile({ [field]: value })).success).toBe(
        false,
      )
    })
  })

  describe('prChangeSummary', () => {
    const rows = (fields: string[]) =>
      fields.flatMap((field) => BAD_COUNTS.map(([label, value]) => [field, label, value] as const))
    const rejects = (field: string, _: string, value: unknown) => {
      expect(prAnalysisResponseSchema.safeParse(withSummary({ [field]: value })).success).toBe(
        false,
      )
    }

    it.each(
      rows(['filesChanged', 'totalLinesAdded', 'totalLinesRemoved', 'filesAdded', 'filesRemoved']),
    )('rejects %s that is %s (guard rule)', rejects)

    it.each(rows(['filesModified', 'filesUnchanged']))('rejects %s that is %s', rejects)
  })
})
