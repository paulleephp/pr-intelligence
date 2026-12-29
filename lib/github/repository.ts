import type { RestEndpointMethodTypes } from '@octokit/rest'
import type { LatestRelease, RepositoryInfo } from '@/lib/types/github/repository'
import { WEBSITE_PROTOCOLS } from './constants'

type RepoData = RestEndpointMethodTypes['repos']['get']['response']['data']
type ReleaseData = RestEndpointMethodTypes['repos']['getLatestRelease']['response']['data']

// The owner sets the website as free text, so only an http(s) URL is shown as a link.
export const toWebsite = (homepage: string | null | undefined): string | null => {
  if (!homepage || !URL.canParse(homepage)) {
    return null
  }
  return WEBSITE_PROTOCOLS.includes(new URL(homepage).protocol) ? homepage : null
}

export const toLatestRelease = (release: ReleaseData): LatestRelease => ({
  name: release.name || release.tag_name,
  tag: release.tag_name,
  url: release.html_url,
  publishedAt: release.published_at ?? null,
})

// `known` is what the PR itself says (owner/repo and its page). `repo` is null if repos.get failed.
export const toRepositoryInfo = (
  known: Pick<RepositoryInfo, 'fullName' | 'url'>,
  repo: RepoData | null,
  latestRelease: LatestRelease | null,
): RepositoryInfo => ({
  fullName: repo?.full_name ?? known.fullName,
  url: repo?.html_url ?? known.url,
  stars: repo?.stargazers_count ?? null,
  forks: repo?.forks_count ?? null,
  description: repo?.description ?? null,
  website: toWebsite(repo?.homepage),
  topics: repo?.topics ?? [],
  latestRelease,
})
