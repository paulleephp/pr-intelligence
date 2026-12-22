// S7-T16 Part 1, step 1: picks recent merged PRs from a few public JS/TS repos and saves GitHub's
// responses as fetched to data/*.jsonl, so count.mts can rerun the numbers without GitHub.
// Run once, with the App token: `GH_TOKEN=<token> node scripts/ai-eval/fetch.mts`.
import { setTimeout as sleep } from 'node:timers/promises'
import { Octokit } from '@octokit/rest'
import { createServer } from 'vite'

// Picked for variety (SPRINT7-TASKS.md S7-T16): a framework, a backend, a CLI, apps with auth.
const REPOS: readonly { owner: string; repo: string; kind: string }[] = [
  { owner: 'vercel', repo: 'next.js', kind: 'framework' },
  { owner: 'fastify', repo: 'fastify', kind: 'backend' },
  { owner: 'npm', repo: 'cli', kind: 'cli' },
  { owner: 'calcom', repo: 'cal.com', kind: 'app with auth' },
  { owner: 'supabase', repo: 'supabase', kind: 'app with auth' },
  { owner: 'excalidraw', repo: 'excalidraw', kind: 'frontend app' },
]

const FILES_PER_PAGE = 100
/** Spaces requests out, well inside GitHub's limits. */
const REQUEST_GAP_MS = 1000
const GITHUB_API_VERSION = '2026-03-10'
const BOT_SUFFIX = '[bot]'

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
// Vite loads the shared TypeScript module (data-files.ts), as count.mts does.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})
const { CANDIDATES_PER_REPO, DATA_FILES, MAX_CHANGED_FILES, PRS_PER_REPO, writeJsonl } =
  await vite.ssrLoadModule('/scripts/ai-eval/data-files.ts')
await vite.close()

let requests = 0
octokit.hook.before('request', async () => {
  requests++
  await sleep(REQUEST_GAP_MS)
})

// Dependency bots are left out: their PRs are lockfile bumps nobody reviews line by line.
const isHumanMerge = ({ merged_at, user }: PullSummary): boolean =>
  merged_at !== null && user?.type !== 'Bot' && !user?.login.endsWith(BOT_SUFFIX)

const fetchFiles = (owner: string, repo: string, pull_number: number) =>
  octokit.paginate(octokit.pulls.listFiles, { owner, repo, pull_number, per_page: FILES_PER_PAGE })

const fetchedAt = new Date().toISOString()
const prs: unknown[] = []
const repositories: unknown[] = []
const pulls: unknown[] = []

for (const { owner, repo, kind } of REPOS) {
  const fullName = `${owner}/${repo}`
  repositories.push({ repo: fullName, repository: (await octokit.repos.get({ owner, repo })).data })
  const { data: closed } = await octokit.pulls.list({
    owner,
    repo,
    state: 'closed',
    sort: 'updated',
    direction: 'desc',
    per_page: CANDIDATES_PER_REPO,
  })
  const candidates = (closed as PullSummary[]).filter(isHumanMerge)
  let count = 0
  for (const { number } of candidates) {
    if (count === PRS_PER_REPO) break
    const pr = (await octokit.pulls.get({ owner, repo, pull_number: number })).data
    const record = {
      repo: fullName,
      kind,
      number,
      url: pr.html_url,
      mergeCommitSha: pr.merge_commit_sha,
      mergedAt: pr.merged_at,
      fetchedAt,
    }
    if (pr.changed_files > MAX_CHANGED_FILES) {
      prs.push({ ...record, skipped: `over ${MAX_CHANGED_FILES} files` })
      continue
    }
    const files = await fetchFiles(owner, repo, number)
    prs.push(record)
    pulls.push({ repo: fullName, number, pr, files })
    count++
  }
  console.log(`${fullName}: ${count} PRs`)
}

writeJsonl(DATA_FILES.prs, prs)
writeJsonl(DATA_FILES.repositories, repositories)
writeJsonl(DATA_FILES.pulls, pulls)
console.log(`Saved ${pulls.length} PRs with ${requests} GitHub requests.`)
