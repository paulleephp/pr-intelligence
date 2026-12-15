/**
 * The S7-T26 fields in the /api/pr/analysis response: analysis.reviewSize (R008) and
 * blastRadius.largestFile. The rest of the blast radius schema: schemas.blast-radius.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { buildAnalysis } from '@/app/components/__tests__/fixtures'
import { blastRadiusSchema } from '@/lib/schemas/blast-radius'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'
import { sized } from './fixtures/review-size'

const response = () => buildAnalysis([sized('src/a.ts', 150)])

const withAnalysis = (change: Record<string, unknown>) => {
  const value = response()
  return { ...value, analysis: { ...value.analysis, ...change } }
}

const radiusWith = (largestFile: unknown) => ({
  ...response().analysis.blastRadius,
  largestFile,
})

describe('blastRadius.largestFile', () => {
  it.each([
    ['a file', { filename: 'src/a.ts', lines: 150, level: 'moderate' }],
    ['null, with nothing counted', null],
  ])('accepts %s', (_, largestFile) => {
    expect(blastRadiusSchema.safeParse(radiusWith(largestFile)).success).toBe(true)
  })

  it.each([
    ['missing', undefined],
    ['negative lines', { filename: 'src/a.ts', lines: -1, level: 'contained' }],
    ['fractional lines', { filename: 'src/a.ts', lines: 1.5, level: 'contained' }],
    ['an unknown level', { filename: 'src/a.ts', lines: 1, level: 'huge' }],
    ['no filename', { lines: 1, level: 'contained' }],
  ])('rejects %s', (_, largestFile) => {
    expect(blastRadiusSchema.safeParse(radiusWith(largestFile)).success).toBe(false)
  })
})

describe('analysis.reviewSize', () => {
  it('passes real engine output through unchanged', () => {
    const value = response()

    expect(value.analysis.reviewSize).toEqual({ lines: 150, severity: 'low' })
    expect(prAnalysisResponseSchema.parse(value)).toEqual(value)
  })

  it('accepts no severity under 100 lines', () => {
    const value = withAnalysis({ reviewSize: { lines: 99, severity: null } })

    expect(prAnalysisResponseSchema.safeParse(value).success).toBe(true)
  })

  it.each([
    ['missing', undefined],
    ['an unknown severity', { lines: 500, severity: 'huge' }],
    ['negative lines', { lines: -1, severity: null }],
    ['no severity field', { lines: 10 }],
  ])('rejects %s', (_, reviewSize) => {
    expect(prAnalysisResponseSchema.safeParse(withAnalysis({ reviewSize })).success).toBe(false)
  })
})
