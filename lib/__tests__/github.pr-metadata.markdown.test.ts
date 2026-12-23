/**
 * getFullPRAnalysis and Markdown (S7.2-T9): Markdown is split off before the summary, the analysis
 * and the Changed files table are built, and comes back as one `markdown` summary. Only
 * @octokit/rest is mocked; the schema round trip is here too, since z.object drops unknown keys.
 */
import { describe, expect, it, vi } from 'vitest'
import { getFullPRAnalysis } from '@/lib/github/pr-metadata/get'
import { prAnalysisResponseSchema } from '@/lib/schemas/pr-analysis'

const { mockOctokit, rawFile, serveFiles } = await vi.hoisted(() => import('./mocks/octokit'))

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

const md = (filename: string, patch = '+# Title\n+const key = "AKIAIOSFODNN7EXAMPLE"') => ({
  filename,
  status: 'added',
  additions: 40,
  deletions: 2,
  patch: `@@ -0,0 +1,2 @@\n${patch}`,
})

const analyze = async (files: ReturnType<typeof rawFile>[]) => {
  serveFiles(files)
  const result = await getFullPRAnalysis('owner', 'repo', 123)
  if (!('analysis' in result)) throw new Error(`expected analysis, got ${JSON.stringify(result)}`)
  return result
}

describe('getFullPRAnalysis: Markdown', () => {
  const FILES = [
    rawFile(0),
    md('README.md'),
    md('openspec/changes/add-x/proposal.md'),
    md('openspec/changes/add-x/tasks.md'),
    md('openspec/changes/archive/2026-01-02-old/design.mdx'),
    rawFile(1),
  ]

  it('returns the Markdown summary and leaves Markdown out of the files and the counts', async () => {
    const result = await analyze(FILES)

    expect(result.markdown).toEqual({ files: 4, specTools: [{ tool: 'openspec', folders: 2 }] })
    expect(result.changedFiles.map((f) => f.filename)).toEqual(['src/file-0.ts', 'src/file-1.ts'])
    expect(result.prChangeSummary).toMatchObject({
      filesChanged: 2,
      filesAdded: 0,
      totalLinesAdded: 2,
      totalLinesRemoved: 0,
    })
  })

  it('reads no Markdown content: findings, files to review and blast radius leave it out', async () => {
    const { analysis } = await analyze(FILES)
    const everywhere = JSON.stringify(analysis)

    expect(analysis.aggregate.totalFindings).toBe(0)
    expect(everywhere).not.toMatch(/\.mdx?"/)
    expect(analysis.blastRadius.fileCount).toMatchObject({ counted: 2, excluded: 0 })
  })

  it('leaves markdown out of a PR with no Markdown', async () => {
    const result = await analyze([rawFile(0)])

    expect(result).not.toHaveProperty('markdown')
  })

  // banh-mi's case: nothing is left to review, and every count is 0.
  it('analyzes an all-Markdown PR as an empty one, with the Markdown summary', async () => {
    const result = await analyze([md('README.md'), md('docs/guide.MD')])

    expect(result.markdown).toEqual({ files: 2 })
    expect(result.changedFiles).toEqual([])
    expect(result.prChangeSummary).toMatchObject({ filesChanged: 0, totalLinesAdded: 0 })
    expect(result.analysis.aggregate.totalFindings).toBe(0)
    expect(result.analysis.unscannedFiles).toEqual([])
    expect(result.analysis.filesToReview).toEqual([])
  })

  describe('prAnalysisResponseSchema', () => {
    it('passes a real response with Markdown through unchanged', async () => {
      const real = await analyze([...FILES, md('.kiro/specs/login/design.md'), md('.specify/a.md')])

      expect(real.markdown?.specTools).toHaveLength(3)
      expect(prAnalysisResponseSchema.parse(real)).toEqual(real)
    })

    it('accepts a response without markdown', async () => {
      expect(prAnalysisResponseSchema.safeParse(await analyze([rawFile(0)])).success).toBe(true)
    })

    const withMarkdown = async (markdown: unknown) => ({
      ...(await analyze([rawFile(0)])),
      markdown,
    })

    it.each([
      ['null (absence means the key is left out)', null],
      ['a missing file count', {}],
      ['a negative file count', { files: -1 }],
      ['a fractional file count', { files: 1.5 }],
      ['an unknown tool', { files: 1, specTools: [{ tool: 'cursor' }] }],
      ['a null folder count', { files: 1, specTools: [{ tool: 'kiro', folders: null }] }],
      ['a fractional folder count', { files: 1, specTools: [{ tool: 'kiro', folders: 0.5 }] }],
      ['specTools that is not an array', { files: 1, specTools: { tool: 'kiro' } }],
    ])('rejects markdown that is %s', async (_, markdown) => {
      expect(prAnalysisResponseSchema.safeParse(await withMarkdown(markdown)).success).toBe(false)
    })
  })
})
