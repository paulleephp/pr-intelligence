import type { RepositoryInfo } from '@/lib/types/github/repository'
import type { ProjectFacts } from '@/types/ui/report'
import { formatShortDate } from './format'

export const PROJECT_INFO_TITLE = 'Project info'

/** The website without its scheme or a trailing slash: "https://acme.dev/" is "acme.dev" (D16). */
export const describeWebsite = (url: string): string =>
  url.replace(/^https?:\/\//i, '').replace(/\/$/, '')

/** The fields Project info shows; empty ones are left out (S7-T9). */
export const buildProjectFacts = (repository: RepositoryInfo): ProjectFacts => {
  const { stars, forks, website, latestRelease, topics } = repository
  const counts = [
    { label: 'Stars', value: stars },
    { label: 'Forks', value: forks },
  ].filter((count): count is { label: string; value: number } => count.value !== null)

  return {
    counts,
    website: website ? { url: website, text: describeWebsite(website) } : null,
    release: latestRelease && {
      url: latestRelease.url,
      name: latestRelease.name,
      date: latestRelease.publishedAt && formatShortDate(latestRelease.publishedAt),
    },
    topics,
  }
}
