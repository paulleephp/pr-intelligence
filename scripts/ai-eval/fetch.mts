// S7-T16 Part 1, step 1: picks recent merged PRs from a few public JS/TS repos and saves GitHub's
// responses as fetched (data/raw/), so count.mts can rerun the numbers without GitHub.
// Run once, with the App token: `GH_TOKEN=<token> node scripts/ai-eval/fetch.mts`.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { Octokit } from '@octokit/rest'

// Picked for variety (SPRINT7-TASKS.md S7-T16): a framework, a backend, a CLI, apps with auth.
const REPOS: readonly { owner: string; repo: string; kind: string }[] = [
  { owner: 'vercel', repo: 'next.js', kind: 'framework' },
  { owner: 'fastify', repo: 'fastify', kind: 'backend' },
  { owner: 'npm', repo: 'cli', kind: 'cli' },
  { owner: 'calcom', repo: 'cal.com', kind: 'app with auth' },
  { owner: 'supabase', repo: 'supabase', kind: 'app with auth' },
  { owner: 'excalidraw', repo: 'excalidraw', kind: 'frontend app' },
]

const PRS_PER_REPO = 5
const CANDIDATES_PER_REPO = 50
const FILES_PER_PAGE = 100
/** The app refuses PRs with more files (lib/github/constants.ts MAX_CHANGED_FILES). */
const MAX_CHANGED_FILES = 300
/** Spaces requests out, well inside GitHub's limits. */
const REQUEST_GAP_MS = 1000
const GITHUB_API_VERSION = '2026-03-10'
const BOT_SUFFIX = '[bot]'

const DATA_DIR = fileURLToPath(new URL('data', import.meta.url))
const RAW_DIR = join(DATA_DIR, 'raw')

type PullSummary = {
  number: number
  merged_at: string | null
  user: { login: string; type: string } | null
}

const token = process.env.GH_TOKEN
if (!token) {
  console.error('GH_TOKEN is not set: run it with the App token (AGENTS.md "Identity").')
  process.exit(1)
}

const octokit = new Octokit({
  auth: token,
  headers: { 'X-GitHub-Api-Version': GITHUB_API_VERSION },
})
let requests = 0
octokit.hook.before('request', async () => {
  requests++
  await sleep(REQUEST_GAP_MS)
})

const writeJson = (file: string, value: unknown): void =>
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)

// Dependency bots are left out: their PRs are lockfile bumps nobody reviews line by line.
const isHumanMerge = ({ merged_at, user }: PullSummary): boolean =>
  merged_at !== null && user?.type !== 'Bot' && !user?.login.endsWith(BOT_SUFFIX)

const fetchFiles = (owner: string, repo: string, pull_number: number) =>
  octokit.paginate(octokit.pulls.listFiles, { owner, repo, pull_number, per_page: FILES_PER_PAGE })

mkdirSync(RAW_DIR, { recursive: true })
const fetchedAt = new Date().toISOString()
const picked: unknown[] = []
const skipped: unknown[] = []

for (const { owner, repo, kind } of REPOS) {
  const repository = (await octokit.repos.get({ owner, repo })).data
  const { data: pulls } = await octokit.pulls.list({
    owner,
    repo,
    state: 'closed',
    sort: 'updated',
    direction: 'desc',
    per_page: CANDIDATES_PER_REPO,
  })
  const candidates = (pulls as PullSummary[]).filter(isHumanMerge)
  let count = 0
  for (const { number } of candidates) {
    if (count === PRS_PER_REPO) break
    const pr = (await octokit.pulls.get({ owner, repo, pull_number: number })).data
    if (pr.changed_files > MAX_CHANGED_FILES) {
      skipped.push({ repo: `${owner}/${repo}`, number, reason: 'over 300 files' })
      continue
    }
    const files = await fetchFiles(owner, repo, number)
    const name = `${owner}__${repo}__${number}.json`
    writeJson(join(RAW_DIR, name), { pr, files, repository })
    picked.push({
      repo: `${owner}/${repo}`,
      kind,
      number,
      url: pr.html_url,
      mergeCommitSha: pr.merge_commit_sha,
      mergedAt: pr.merged_at,
      raw: `raw/${name}`,
    })
    count++
  }
  console.log(`${owner}/${repo}: ${count} PRs`)
}

writeJson(join(DATA_DIR, 'prs.json'), {
  fetchedAt,
  selection:
    `The ${PRS_PER_REPO} most recently updated merged PRs per repo, from the latest ` +
    `${CANDIDATES_PER_REPO} closed PRs (sort=updated), skipping bot authors and PRs over ` +
    `${MAX_CHANGED_FILES} files (the app refuses those).`,
  repos: REPOS,
  prs: picked,
  skipped,
})
console.log(`Saved ${picked.length} PRs with ${requests} GitHub requests.`)
