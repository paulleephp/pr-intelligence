/**
 * getFullPRAnalysis's "Ask Claude" preview (S7-T1): built from the same pulls.get the file limit
 * reads (the PR's text and whether its repository is private), with no prompt text or code in
 * the response. Only @octokit/rest is mocked (./mocks/octokit.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getFullPRAnalysis } from '@/lib/github/pr-metadata/get'
import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import { MOCK_SECRETS } from './fixtures/rules'

const { mockOctokit, mockPullsGet, mockListFiles, serveFiles } = await vi.hoisted(
  () => import('./mocks/octokit'),
)

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

const HASH = {
  filename: 'src/hash.ts',
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -0,0 +1 @@\n+const digest = md5(password)',
}

const analyze = async (): Promise<PRAnalysisResponse> => {
  const result = await getFullPRAnalysis('owner', 'repo', 123)
  if (!('askClaude' in result)) throw new Error(`expected analysis, got ${JSON.stringify(result)}`)
  return result
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  mockPullsGet.mockReset()
  mockListFiles.mockReset()
  vi.restoreAllMocks()
})

describe('getFullPRAnalysis: Ask Claude', () => {
  it(`previews a public PR's prompt: each finding's outcome and the sizes`, async () => {
    serveFiles([HASH])

    const { askClaude, analysis } = await analyze()

    expect(askClaude).toMatchObject({ available: true, findings: [{ outcome: 'sent' }] })
    expect(askClaude.findings.map((f) => f.id)).toEqual(
      analysis.aggregate.findings.map((f) => f.id),
    )
    expect(askClaude.promptBytes).toBeGreaterThan(0)
    expect(askClaude.promptChars).toBeGreaterThan(0)
  })

  it('offers nothing for a private repository, from the same pulls.get', async () => {
    serveFiles([HASH], { isPrivate: true })

    expect((await analyze()).askClaude).toEqual({
      available: false,
      reason: 'private-repo',
      findings: [],
    })
    expect(mockPullsGet).toHaveBeenCalledOnce()
  })

  // S8-C18: a PR with no findings gets a general review of its JS/TS changes.
  it('offers a general review for a PR with no findings', async () => {
    serveFiles([{ ...HASH, patch: '@@ -0,0 +1 @@\n+const a = 1' }])

    const { askClaude } = await analyze()
    expect(askClaude).toMatchObject({ available: true, mode: 'general-review', findings: [] })
    expect(askClaude).not.toHaveProperty('notIncluded')
  })

  // R04 is the PR's only finding: the route passes the whole-PR rules (#291).
  it(`lists R04's row for a PR whose only finding is its size`, async () => {
    const lines = Array.from({ length: 120 }, (_, i) => `+export const a${i} = ${i}`)
    serveFiles([{ ...HASH, additions: 120, patch: `@@ -0,0 +1,120 @@\n${lines.join('\n')}` }])

    expect((await analyze()).askClaude).toMatchObject({
      available: true,
      mode: 'general-review',
      findings: [{ id: 'R04', outcome: 'deterministic' }],
    })
  })

  it('sends neither code nor the PR text to the browser', async () => {
    serveFiles([HASH], { title: 'Hash passwords', body: 'Switch the digest' })

    const text = JSON.stringify((await analyze()).askClaude)

    expect(text).not.toContain('md5')
    expect(text).not.toContain('Hash passwords')
    expect(text).not.toContain('Switch the digest')
  })

  // The description is scanned like code: a secret in it leaves it out of the prompt, which
  // shows here only as a smaller prompt.
  it('measures the prompt without a description that may hold a secret', async () => {
    serveFiles([HASH], { body: 'Short note' })
    const withNote = (await analyze()).askClaude.promptBytes ?? 0
    serveFiles([HASH], { body: `Short note ${MOCK_SECRETS.ghp}` })
    const withSecret = (await analyze()).askClaude.promptBytes ?? 0
    serveFiles([HASH])
    const without = (await analyze()).askClaude.promptBytes ?? 0

    expect(withNote).toBeGreaterThan(without)
    expect(withSecret).toBe(without)
  })
})
