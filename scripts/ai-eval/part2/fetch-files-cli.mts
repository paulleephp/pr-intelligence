// S7.2-T19: every changed file of each Part 2 case's PR, so a message can list the PR's files
// and show matching checks added in other files. Read-only GitHub calls, one per PR (more for a
// PR past 100 files), with the App token: `GH_TOKEN=<token> node scripts/ai-eval/part2/fetch-files-cli.mts`.
// Writes data/part2-pr-files.jsonl; JS/TS files keep their patch, the others only their counts.
// Hand-written cases have no PR and need nothing.
import { setTimeout as sleep } from 'node:timers/promises'
import { Octokit } from '@octokit/rest'
import { createServer } from 'vite'

const FILES_PER_PAGE = 100
/** A pause before each request, to stay well inside GitHub's limits. */
const REQUEST_GAP_MS = 1000
const GITHUB_API_VERSION = '2026-03-10'
const PR_URL = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)$/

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

// Vite loads the shared TypeScript modules with the repo's `@` alias, as count.mts does.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { DATA_FILES_PART2, writeJsonl } = await vite.ssrLoadModule(
    '/scripts/ai-eval/data-files.ts',
  )
  const { readCases } = await vite.ssrLoadModule('/scripts/ai-eval/part2/cases.ts')
  const { JS_TS_FILE_PATTERN } = await vite.ssrLoadModule('/lib/diff/regex/file.ts')
  const sources: string[] = [
    ...new Set<string>(readCases().map((c: { source: string }) => c.source)),
  ].filter((source) => source !== 'hand-written')
  const records: unknown[] = []
  for (const source of sources) {
    const match = PR_URL.exec(source)
    if (!match) throw new Error(`Not a PR URL: ${source}`)
    const [, owner, repo, number] = match
    const files = await octokit.paginate(octokit.pulls.listFiles, {
      owner,
      repo,
      pull_number: Number(number),
      per_page: FILES_PER_PAGE,
    })
    records.push({
      source,
      files: files.map(({ filename, status, additions, deletions, patch }) => ({
        filename,
        status,
        additions,
        deletions,
        ...(patch && JS_TS_FILE_PATTERN.test(filename) && { patch }),
      })),
    })
    console.log(`${source}: ${files.length} files`)
  }
  writeJsonl(DATA_FILES_PART2.prFiles, records)
  console.log(`Saved ${records.length} PRs with ${requests} GitHub requests.`)
} finally {
  await vite.close()
}
