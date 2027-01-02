import type { PrRecording, RecordedResponse, RepoRecording } from '@/lib/types/github/e2e'
import type { SyntheticFile, SyntheticPr } from '@/lib/types/github/synthetic'
import { countChanges } from './patch'

// Made-up names that can't belong to anyone: GitHub logins can't contain a dot, and `.example`
// is a domain reserved for examples (RFC 2606), so the avatar URL never loads.
export const SYNTHETIC_OWNER = 'synthetic.example'
export const SYNTHETIC_REPO = 'shop'
const AUTHOR = 'synthetic.author'
const AVATAR_URL = `https://avatar.example/${AUTHOR}`

const GITHUB = 'https://github.com'
const GITHUB_API = 'https://api.github.com'
const FULL_NAME = `${SYNTHETIC_OWNER}/${SYNTHETIC_REPO}`
const REPO_URL = `${GITHUB}/${FULL_NAME}`
const BASE_BRANCH = 'main'
const OK = 200
const NOT_FOUND = 404

const ok = (data: unknown): RecordedResponse => ({ status: OK, data })

/** The PR's page, the URL the e2e specs analyze. */
export const syntheticPrUrl = (prNumber: number): string => `${REPO_URL}/pull/${prNumber}`

// The repository as a PR names it, in its `head` and `base`.
const repoRef = {
  full_name: FULL_NAME,
  html_url: REPO_URL,
  url: `${GITHUB_API}/repos/${FULL_NAME}`,
  private: false,
}

// One file as pulls.listFiles sends it.
const fileData = ({ filename, status, patch }: SyntheticFile) => {
  const { additions, deletions } = countChanges(patch)
  const changes = additions + deletions
  return patch === undefined
    ? { filename, status, additions, deletions, changes }
    : { filename, status, additions, deletions, changes, patch }
}

// The PR as pulls.get sends it, cut down to the fields our server reads, plus the line counts.
const pullData = (pr: SyntheticPr, files: ReturnType<typeof fileData>[]) => ({
  number: pr.number,
  title: pr.title,
  body: pr.body,
  state: 'open',
  merged: false,
  mergeable: pr.mergeable,
  draft: false,
  labels: [],
  user: { login: AUTHOR, avatar_url: AVATAR_URL, html_url: `${GITHUB}/${AUTHOR}` },
  created_at: pr.createdAt,
  updated_at: pr.createdAt,
  html_url: syntheticPrUrl(pr.number),
  head: { ref: `synthetic-${pr.number}`, repo: repoRef },
  base: { ref: BASE_BRANCH, repo: repoRef },
  changed_files: files.length,
  additions: files.reduce((sum, file) => sum + file.additions, 0),
  deletions: files.reduce((sum, file) => sum + file.deletions, 0),
  commits: 1,
})

/** What pulls.get and pulls.listFiles answer for the PR. */
export const prRecording = (pr: SyntheticPr): PrRecording => {
  const files = pr.files.map(fileData)
  return { pull: ok(pullData(pr, files)), files: ok(files) }
}

/** What repos.get answers, and repos.getLatestRelease: not found, as for a repo with no release. */
export const repoRecording = (): RepoRecording => ({
  repo: ok({
    full_name: FULL_NAME,
    html_url: REPO_URL,
    description: 'A made-up shop for the e2e specs',
    homepage: null,
    topics: [],
    stargazers_count: 0,
    forks_count: 0,
    private: false,
  }),
  release: { status: NOT_FOUND, data: { message: 'Not Found' } },
})
