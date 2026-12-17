// The repository a PR belongs to (S7-T8). If GitHub's repository request fails, only fullName and
// url are known (they come from the PR), so the counts are null and topics is empty.

export interface LatestRelease {
  name: string // The release's title, or its tag when it has none.
  tag: string
  url: string
  publishedAt: string | null
}

export interface RepositoryInfo {
  fullName: string // owner/repo
  url: string
  stars: number | null
  forks: number | null
  description: string | null
  website: string | null // Only an http: or https: URL.
  topics: string[]
  latestRelease: LatestRelease | null
}
