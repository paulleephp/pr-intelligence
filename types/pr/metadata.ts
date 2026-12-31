import type { PR_STATUS_MAP } from '@/lib/shared/pr-status'
import type { RepositoryInfo } from '@/lib/types/github/repository'

// Our PR states, from the one map the GitHub client and the schema use.
export type PRStatus = (typeof PR_STATUS_MAP)[keyof typeof PR_STATUS_MAP]

export interface GitHubUser {
  login: string
  avatar_url: string
  html_url: string
}

export interface PRLabel {
  name: string
  color: string
}

export interface PRMetadata {
  number: number
  title: string
  state: PRStatus
  user: GitHubUser
  createdAt: string
  updatedAt: string
  mergeable: boolean | null
  labels: PRLabel[]
  head: { repo: { url: string } }
  base: { repo: { url: string }; ref: string }
  html_url: string
  repository: RepositoryInfo
}
