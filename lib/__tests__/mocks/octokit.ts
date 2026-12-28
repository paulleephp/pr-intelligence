/**
 * Mock of @octokit/rest for lib/github tests.
 *
 * Load it through vi.hoisted so vi.mock's factory and the test share the same instances:
 *
 *   const { mockOctokit } = await vi.hoisted(() => import("./mocks/octokit"));
 *   vi.mock("@octokit/rest", () => ({ Octokit: mockOctokit }));
 */
import { vi } from 'vitest'
import { releaseData, repoData } from '../fixtures/github-repository'

export const mockPullsGet = vi.fn()
export const mockListFiles = vi.fn()
/** By default the repository is found and has a release (S7-T8); mockReset brings these back. */
export const mockReposGet = vi.fn(async () => ({ data: repoData }))
export const mockGetLatestRelease = vi.fn(async () => ({ data: releaseData }))
/** client.ts registers its budget hooks on these when it loads (S7-T20). */
export const mockHookAfter = vi.fn()
export const mockHookError = vi.fn()

/** Mirrors Octokit's paginate(): request pages until one comes back short. */
export const mockPaginate = vi.fn(
  async (method: (params: object) => Promise<{ data: unknown[] }>, params: object) => {
    const perPage = (params as { per_page?: number }).per_page ?? 30
    const all: unknown[] = []
    for (let page = 1; ; page++) {
      const { data } = await method({ ...params, per_page: perPage, page })
      all.push(...data)
      if (data.length < perPage) return all
    }
  },
)

// Vitest 4+: a mock invoked with `new` must use `function` (or `class`), not an arrow fn.
// biome-ignore lint/complexity/useArrowFunction: client.ts calls `new Octokit()`; an arrow fn can't be constructed.
export const mockOctokit = vi.fn(function () {
  return {
    pulls: { get: mockPullsGet, listFiles: mockListFiles },
    repos: { get: mockReposGet, getLatestRelease: mockGetLatestRelease },
    paginate: mockPaginate,
    hook: { after: mockHookAfter, error: mockHookError },
  }
})

export type RawFile = {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
}

/** A small modified .ts file with no findings: src/file-<i>.ts. */
export const rawFile = (i: number): RawFile => ({
  filename: `src/file-${i}.ts`,
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -1 +1,2 @@\n+const x = 1;',
})

/** What the analysis reads from pulls.get besides the file count (S7-T1). */
export interface ServedPull {
  title?: string
  body?: string | null
  isPrivate?: boolean
}

/**
 * Makes GitHub answer for a PR with these files: pulls.get gives their number and what "Ask
 * Claude" reads (the PR's text, whether the repository is private), and listFiles honours
 * page/per_page (default 30).
 */
export const serveFiles = (
  files: RawFile[],
  { title = 'Test PR', body = null, isPrivate = false }: ServedPull = {},
) => {
  mockPullsGet.mockResolvedValue({
    data: { changed_files: files.length, title, body, base: { repo: { private: isPrivate } } },
  })
  mockListFiles.mockImplementation(
    async ({ page = 1, per_page = 30 }: { page?: number; per_page?: number }) => ({
      data: files.slice((page - 1) * per_page, page * per_page),
    }),
  )
}
