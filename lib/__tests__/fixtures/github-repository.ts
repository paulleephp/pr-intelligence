/**
 * The repository a PR belongs to (S7-T8): what repos.get and repos.getLatestRelease answer, and
 * the RepositoryInfo fetchPRMetadata makes of them. The base repo of every pulls.get fixture in
 * ./github.ts is owner/repo. Tests: github.repository.test.ts.
 */
import type { RepositoryInfo } from '@/lib/types/github/repository'

/** What the PR itself says about its repository (base.repo). */
export const prBaseRepo = {
  url: 'https://api.github.com/repos/owner/repo',
  full_name: 'owner/repo',
  html_url: 'https://github.com/owner/repo',
}

/** repos.get, with a field the client drops (id). */
export const repoData = {
  id: 1,
  full_name: 'owner/repo',
  html_url: 'https://github.com/owner/repo',
  stargazers_count: 1234,
  forks_count: 56,
  description: 'A test repository',
  homepage: 'https://repo.example.com',
  topics: ['typescript', 'testing'],
}

/** repos.getLatestRelease, with a field the client drops (id). */
export const releaseData = {
  id: 2,
  name: 'Version 2.0',
  tag_name: 'v2.0.0',
  html_url: 'https://github.com/owner/repo/releases/tag/v2.0.0',
  published_at: '2024-01-01T00:00:00Z',
}

export const mappedRelease = {
  name: 'Version 2.0',
  tag: 'v2.0.0',
  url: 'https://github.com/owner/repo/releases/tag/v2.0.0',
  publishedAt: '2024-01-01T00:00:00Z',
}

/** What fetchPRMetadata makes of repoData and releaseData. */
export const mappedRepository: RepositoryInfo = {
  fullName: 'owner/repo',
  url: 'https://github.com/owner/repo',
  stars: 1234,
  forks: 56,
  description: 'A test repository',
  website: 'https://repo.example.com',
  topics: ['typescript', 'testing'],
  latestRelease: mappedRelease,
}

/** When repos.get fails, only what the PR says is known. */
export const repositoryFromPrOnly: RepositoryInfo = {
  fullName: 'owner/repo',
  url: 'https://github.com/owner/repo',
  stars: null,
  forks: null,
  description: null,
  website: null,
  topics: [],
  latestRelease: mappedRelease,
}
