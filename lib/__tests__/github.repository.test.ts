/**
 * The repository a PR belongs to (S7-T8): the helpers in lib/github/repository.ts, and how
 * fetchPRMetadata fills `repository` from repos.get and repos.getLatestRelease. Repository info is
 * extra, so a failure there leaves it partly null and the PR still loads. Data:
 * ./fixtures/github-repository.ts. The schema: schemas.pr-metadata.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPRMetadata } from '@/lib/github/client'
import { toLatestRelease, toRepositoryInfo, toWebsite } from '@/lib/github/repository'
import { HTTP_STATUS } from '../constants'
import { octokit } from './fixtures/github'
import {
  mappedRelease,
  mappedRepository,
  prBaseRepo,
  releaseData,
  repoData,
  repositoryFromPrOnly,
} from './fixtures/github-repository'

const { mockOctokit, mockPullsGet, mockReposGet, mockGetLatestRelease } = await vi.hoisted(
  () => import('./mocks/octokit'),
)

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

/** Shaped like Octokit's RequestError. */
const githubError = (status: number) =>
  Object.assign(new Error(`GitHub answered ${status}`), { status, response: { status } })

const known = { fullName: prBaseRepo.full_name, url: prBaseRepo.html_url }

describe('toWebsite', () => {
  it.each(['https://repo.example.com', 'http://repo.example.com/docs'])(
    'keeps an http(s) URL: %s',
    (homepage) => {
      expect(toWebsite(homepage)).toBe(homepage)
    },
  )

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['empty', ''],
    ['a bare domain', 'a.dev'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['an ftp: URL', 'ftp://repo.example.com'],
    ['a mailto: URL', 'mailto:someone@example.com'],
    ['a data: URL', 'data:text/html,<p>hi</p>'],
  ])('gives null for %s', (_, homepage) => {
    expect(toWebsite(homepage)).toBeNull()
  })
})

describe('toLatestRelease', () => {
  it('maps every field', () => {
    expect(toLatestRelease(releaseData as never)).toEqual(mappedRelease)
  })

  it.each([
    ['null', null],
    ['empty', ''],
  ])('falls back to the tag when the title is %s', (_, name) => {
    expect(toLatestRelease({ ...releaseData, name } as never).name).toBe('v2.0.0')
  })

  it('gives publishedAt null for a release not yet published', () => {
    expect(toLatestRelease({ ...releaseData, published_at: null } as never).publishedAt).toBeNull()
  })
})

describe('toRepositoryInfo', () => {
  it('maps every field of repos.get', () => {
    expect(toRepositoryInfo(known, repoData as never, mappedRelease)).toEqual(mappedRepository)
  })

  it('keeps only what the PR says when repos.get failed', () => {
    expect(toRepositoryInfo(known, null, mappedRelease)).toEqual(repositoryFromPrOnly)
  })

  it('keeps zero stars and forks as 0, not null', () => {
    const repo = { ...repoData, stargazers_count: 0, forks_count: 0 }
    expect(toRepositoryInfo(known, repo as never, null)).toMatchObject({ stars: 0, forks: 0 })
  })

  it('gives null and [] for a repository without description, website or topics', () => {
    const repo = { ...repoData, description: null, homepage: null, topics: undefined }
    expect(toRepositoryInfo(known, repo as never, null)).toMatchObject({
      description: null,
      website: null,
      topics: [],
      latestRelease: null,
    })
  })

  it("drops a website that isn't http(s)", () => {
    const repo = { ...repoData, homepage: 'javascript:alert(1)' }
    expect(toRepositoryInfo(known, repo as never, null).website).toBeNull()
  })
})

describe('fetchPRMetadata: repository', () => {
  let consoleError: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockPullsGet.mockResolvedValue(octokit.pullsGetSuccess)
  })

  afterEach(() => {
    mockPullsGet.mockReset()
    mockReposGet.mockReset()
    mockGetLatestRelease.mockReset()
    vi.restoreAllMocks()
  })

  it('asks for the repository and its latest release, and maps them', async () => {
    const result = await fetchPRMetadata('owner', 'repo', 123)

    expect(mockReposGet).toHaveBeenCalledExactlyOnceWith({ owner: 'owner', repo: 'repo' })
    expect(mockGetLatestRelease).toHaveBeenCalledExactlyOnceWith({ owner: 'owner', repo: 'repo' })
    expect(result.repository).toEqual(mappedRepository)
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('gives latestRelease null, without logging, for a repository with no release (404)', async () => {
    mockGetLatestRelease.mockRejectedValueOnce(githubError(HTTP_STATUS.NOT_FOUND))

    const result = await fetchPRMetadata('owner', 'repo', 123)

    expect(result.repository).toEqual({ ...mappedRepository, latestRelease: null })
    expect(consoleError).not.toHaveBeenCalled()
  })

  it.each([
    ['a server error', githubError(500)],
    ['a forbidden request', githubError(HTTP_STATUS.FORBIDDEN)],
    ['a network error', new Error('Network error')],
  ])('gives latestRelease null and logs the error for %s', async (_, error) => {
    mockGetLatestRelease.mockRejectedValueOnce(error)

    const result = await fetchPRMetadata('owner', 'repo', 123)

    expect(result.repository.latestRelease).toBeNull()
    expect(consoleError).toHaveBeenCalledWith('Failed to fetch latest release:', error)
  })

  it('still returns the PR when repos.get fails, with what the PR says about its repository', async () => {
    const error = githubError(500)
    mockReposGet.mockRejectedValueOnce(error)

    const result = await fetchPRMetadata('owner', 'repo', 123)

    expect(result).toMatchObject({ number: 123, title: 'Test PR' })
    expect(result.repository).toEqual(repositoryFromPrOnly)
    expect(consoleError).toHaveBeenCalledWith('Failed to fetch repository:', error)
  })

  it('still returns the PR when both repository requests fail', async () => {
    mockReposGet.mockRejectedValueOnce(githubError(HTTP_STATUS.FORBIDDEN))
    mockGetLatestRelease.mockRejectedValueOnce(githubError(HTTP_STATUS.NOT_FOUND))

    const result = await fetchPRMetadata('owner', 'repo', 123)

    expect(result.repository).toEqual({ ...repositoryFromPrOnly, latestRelease: null })
  })

  it('fails as before when pulls.get fails, whatever the repository requests do', async () => {
    const error = githubError(HTTP_STATUS.NOT_FOUND)
    mockPullsGet.mockReset()
    mockPullsGet.mockRejectedValueOnce(error)

    await expect(fetchPRMetadata('owner', 'repo', 999)).rejects.toBe(error)
  })
})
