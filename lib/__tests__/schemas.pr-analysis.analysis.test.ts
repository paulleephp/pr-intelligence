/**
 * prAnalysisResponseSchema's analysis, filesToReview and aggregate fields, on real engine output
 * with one field changed. The rest of the response: schemas.pr-analysis.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { buildAnalysis } from '@/app/components/__tests__/report-fixtures'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'
import { ANALYSIS_FILES } from './fixtures/pr-analysis'

describe('prAnalysisResponseSchema', () => {
  /** Real engine output for ANALYSIS_FILES. */
  const response = () => buildAnalysis(ANALYSIS_FILES)
  const withAnalysis = (overrides: object) => {
    const r = response()
    return { ...r, analysis: { ...r.analysis, ...overrides } }
  }
  const withAggregate = (overrides: object) =>
    withAnalysis({ aggregate: { ...response().analysis.aggregate, ...overrides } })

  describe('analysis', () => {
    it.each([
      ['a missing fileTypes (guard rule)', { fileTypes: undefined }],
      ['an unknown file type', { fileTypes: { 'src/a.ts': 'images' } }],
      ['unscannedFiles that is not an array (guard rule)', { unscannedFiles: {} }],
      [
        'an unknown unscanned reason (guard rule)',
        { unscannedFiles: [{ filename: 'a.png', reason: 'too-large' }] },
      ],
      [
        'an unscanned file without filename (guard rule)',
        { unscannedFiles: [{ reason: 'binary' }] },
      ],
    ])('rejects %s', (_, overrides) => {
      expect(prAnalysisResponseSchema.safeParse(withAnalysis(overrides)).success).toBe(false)
    })
  })

  // fileToReviewSchema (S7-T22).
  describe('filesToReview', () => {
    const withFiles = (filesToReview: unknown) => withAnalysis({ filesToReview })
    const parses = (value: unknown) => prAnalysisResponseSchema.safeParse(value).success

    it.each([
      ['missing', undefined],
      ['not an array', {}],
    ])('rejects filesToReview that is %s', (_, value) => {
      expect(parses(withFiles(value))).toBe(false)
    })

    it.each([
      ['a missing filename', { kind: 'env' }],
      ['a missing kind', { filename: '.env' }],
      ['an unknown kind', { filename: 'a.yml', kind: 'yaml' }],
      ['an unknown migration change', { filename: 'm.sql', kind: 'migration', change: 'renamed' }],
      [
        'a likelyPermissionChange that is a string',
        { filename: 'a.sh', kind: 'script', likelyPermissionChange: 'yes' },
      ],
    ])('rejects an entry with %s', (_, entry) => {
      expect(parses(withFiles([entry]))).toBe(false)
    })

    it.each([
      'migration',
      'dependencies',
      'env',
      'config',
      'ci',
      'infrastructure',
      'script',
      'auth',
      'security',
      'tests',
    ])('accepts the kind %s without its optional fields', (kind) => {
      expect(parses(withFiles([{ filename: 'f', kind }]))).toBe(true)
    })

    it.each(['added', 'modified', 'deleted'])('accepts the migration change %s', (change) => {
      expect(parses(withFiles([{ filename: 'm.sql', kind: 'migration', change }]))).toBe(true)
    })
  })

  describe('aggregate', () => {
    it.each(['findings', 'ruleCounts', 'severityCounts', 'fileSeverity', 'fileSeverityCounts'])(
      'rejects a missing %s (guard rule)',
      (field) => {
        expect(
          prAnalysisResponseSchema.safeParse(withAggregate({ [field]: undefined })).success,
        ).toBe(false)
      },
    )

    it.each([
      [
        'severityCounts without a critical count',
        { severityCounts: { low: 0, medium: 0, high: 0 } },
      ],
      ['a negative totalFindings', { totalFindings: -1 }],
      ['an unknown overallSeverity', { overallSeverity: 'urgent' }],
      [
        'a finding with an unknown severity',
        { findings: [{ ruleId: 'R03', severity: 'urgent', filename: 'a', message: 'm' }] },
      ],
    ])('rejects %s', (_, overrides) => {
      expect(prAnalysisResponseSchema.safeParse(withAggregate(overrides)).success).toBe(false)
    })

    it('accepts overallSeverity: null (no findings)', () => {
      expect(
        prAnalysisResponseSchema.safeParse(withAggregate({ overallSeverity: null })).success,
      ).toBe(true)
    })
  })
})
