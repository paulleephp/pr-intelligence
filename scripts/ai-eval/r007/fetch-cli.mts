// S8-C4: samples recent merged PRs that change JS/TS test or fixture files, from the repos in
// data/r007-repos.json, and saves those files' patches to data/r007-pulls.jsonl. Read-only GitHub
// calls with the App token: `GH_TOKEN=<token> node scripts/ai-eval/r007/fetch-cli.mts`.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { Octokit } from '@octokit/rest'
import { createServer } from 'vite'

/** How many closed PRs to look at per repo, and how many with test files to keep. */
const CANDIDATES_PER_REPO = 60
const PRS_PER_REPO = 15
const FILES_PER_PAGE = 100
/** Past this many files a PR is skipped, as the app refuses PRs over 300 files. */
const MAX_CHANGED_FILES = 300
/** A pause before each request, to stay well inside GitHub's limits. */
const REQUEST_GAP_MS = 700
const GITHUB_API_VERSION = '2026-03-10'
const BOT_SUFFIX = '[bot]'

type PullSummary = {
  number: number
  html_url: string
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

// Dependency bots are left out: their PRs are lockfile bumps.
const isHumanMerge = ({ merged_at, user }: PullSummary): boolean =>
  merged_at !== null && user?.type !== 'Bot' && !user?.login.endsWith(BOT_SUFFIX)

const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { DATA_DIR, writeJsonl } = await vite.ssrLoadModule('/scripts/ai-eval/data-files.ts')
  const { R007_FILES } = await vite.ssrLoadModule('/scripts/ai-eval/r007/sources.ts')
  const { isScannedTestFile } = await vite.ssrLoadModule('/scripts/ai-eval/r007/scan.ts')
  const repos: { owner: string; repo: string }[] = JSON.parse(
    readFileSync(join(DATA_DIR, R007_FILES.repos), 'utf8'),
  )
  const records: unknown[] = []
  for (const { owner, repo } of repos) {
    const { data: closed } = await octokit.pulls.list({
      owner,
      repo,
      state: 'closed',
      sort: 'updated',
      direction: 'desc',
      per_page: CANDIDATES_PER_REPO,
    })
    let kept = 0
    for (const pull of (closed as PullSummary[]).filter(isHumanMerge)) {
      if (kept === PRS_PER_REPO) break
      const files = await octokit.paginate(octokit.pulls.listFiles, {
        owner,
        repo,
        pull_number: pull.number,
        per_page: FILES_PER_PAGE,
      })
      if (files.length >= MAX_CHANGED_FILES) continue
      const tests = files
        .map(({ filename, status, patch }) => ({ filename, status, patch }))
        .filter(isScannedTestFile)
      if (tests.length === 0) continue
      records.push({
        repo: `${owner}/${repo}`,
        number: pull.number,
        url: pull.html_url,
        files: tests,
      })
      kept++
    }
    console.log(`${owner}/${repo}: ${kept} PRs with test files`)
  }
  writeJsonl(R007_FILES.pulls, records)
  console.log(`Saved ${records.length} PRs with ${requests} GitHub requests.`)
} finally {
  await vite.close()
}
