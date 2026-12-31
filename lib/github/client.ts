import { Octokit, type RestEndpointMethodTypes } from '@octokit/rest'
import { HTTP_STATUS } from '@/lib/constants'
import { PRFileStatus } from '@/lib/shared/file-status'
import type { GitHubRequestError } from '@/lib/types/github/errors'
import type { LatestRelease } from '@/lib/types/github/repository'
import type { ChangedFile, PullForAnalysis } from '@/lib/types/pr/metadata'
import type { PRLabel, PRMetadata, PRStatus } from '@/types/pr/metdata'
import { recordGitHubBudget } from './budget'
import { CHANGED_FILES_PER_PAGE, GITHUB_API_VERSION, PR_STATUS_MAP } from './constants'
import { replayFromRecordings } from './e2e/replay'
import { toLatestRelease, toRepositoryInfo } from './repository'

const githubClient = new Octokit({
  auth: process.env.GITHUB_TOKEN,
  headers: { 'X-GitHub-Api-Version': GITHUB_API_VERSION },
})

// Every response carries GitHub's count for the token; keep the latest (S7-T20).
githubClient.hook.after('request', (response) => {
  recordGitHubBudget(response.headers)
})
githubClient.hook.error('request', (error) => {
  recordGitHubBudget((error as GitHubRequestError).response?.headers)
  throw error
})

// Local e2e runs only (S7-T30). The server build replaces the flag with undefined
// (vite.server.config.mts), so build/server.js never replays.
if (process.env.E2E_RECORDINGS === '1') {
  replayFromRecordings(githubClient)
}

// Repository info is extra: a failure leaves it null and the PR still loads (S7-T8).
const fetchRepoSafe = async (owner: string, repo: string) => {
  try {
    return (await githubClient.repos.get({ owner, repo })).data
  } catch (error) {
    console.error('Failed to fetch repository:', error)
    return null
  }
}

// No release yet is a 404, which isn't an error.
const fetchLatestReleaseSafe = async (
  owner: string,
  repo: string,
): Promise<LatestRelease | null> => {
  try {
    return toLatestRelease((await githubClient.repos.getLatestRelease({ owner, repo })).data)
  } catch (error) {
    if ((error as GitHubRequestError).status !== HTTP_STATUS.NOT_FOUND) {
      console.error('Failed to fetch latest release:', error)
    }
    return null
  }
}

export async function fetchPRMetadata(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<PRMetadata> {
  const [response, repoData, latestRelease]: [
    RestEndpointMethodTypes['pulls']['get']['response'],
    Awaited<ReturnType<typeof fetchRepoSafe>>,
    LatestRelease | null,
  ] = await Promise.all([
    githubClient.pulls.get({ owner, repo, pull_number: prNumber }),
    fetchRepoSafe(owner, repo),
    fetchLatestReleaseSafe(owner, repo),
  ])

  const prData = response.data
  const knownRepository = { fullName: prData.base.repo.full_name, url: prData.base.repo.html_url }
  const rawLabels = prData.labels ?? []
  const transformedLabels: PRLabel[] = rawLabels.map((label: PRLabel) => ({
    name: label.name,
    color: label.color,
  }))

  const closedState: PRStatus = prData.merged ? PR_STATUS_MAP.MERGED : PR_STATUS_MAP.CLOSED
  const state: PRStatus = prData.state === PR_STATUS_MAP.CLOSED ? closedState : PR_STATUS_MAP.OPEN

  return {
    number: prData.number,
    title: prData.title,
    state,
    user: {
      login: prData.user.login,
      avatar_url: prData.user.avatar_url,
      html_url: prData.user.html_url,
    },
    createdAt: prData.created_at,
    updatedAt: prData.updated_at,
    mergeable: prData.mergeable ?? null,
    labels: transformedLabels,
    head: { repo: { url: prData.head.repo?.url ?? '' } },
    base: { repo: { url: prData.base.repo.url }, ref: prData.base.ref },
    html_url: prData.html_url,
    repository: toRepositoryInfo(knownRepository, repoData, latestRelease),
  }
}

/** What the analysis reads from `pulls.get`: the file count for the limit, and for "Ask Claude"
 * the PR's text and whether its repository is private (S7-T1). */
export async function fetchPullForAnalysis(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<PullForAnalysis> {
  const { data } = await githubClient.pulls.get({ owner, repo, pull_number: prNumber })
  return {
    changedFiles: data.changed_files,
    title: data.title,
    body: data.body,
    isPrivate: data.base.repo.private,
  }
}

const FILE_STATUSES: ReadonlySet<string> = new Set(Object.values(PRFileStatus))

const isFileStatus = (status: string): status is PRFileStatus => FILE_STATUSES.has(status)

// A status GitHub may add later is read as a modified file, with a warning that names only the
// status, so the analysis still runs (S8-C26).
const toFileStatus = (status: string): PRFileStatus => {
  if (isFileStatus(status)) return status

  console.warn(`Unknown GitHub file status "${status}", read as modified`)
  return PRFileStatus.Modified
}

export async function fetchChangedFiles(
  owner: string,
  repo: string,
  prNumber: number,
): Promise<ChangedFile[]> {
  const files = await githubClient.paginate(githubClient.pulls.listFiles, {
    owner,
    repo,
    pull_number: prNumber,
    per_page: CHANGED_FILES_PER_PAGE,
  })

  const transformedFiles: ChangedFile[] = files.map((file) => ({
    filename: file.filename,
    status: toFileStatus(file.status),
    additions: file.additions ?? 0,
    deletions: file.deletions ?? 0,
    patch: file.patch ?? '',
  }))

  return transformedFiles
}
