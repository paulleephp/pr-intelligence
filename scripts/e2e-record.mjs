#!/usr/bin/env node
// `pnpm run e2e:record` (S7-T30): saves GitHub's responses for the PRs in e2e/recorded-prs.json, so
// `pnpm run e2e` can replay them without calling GitHub. Run it after a fixture PR changes or a
// recording is missing. Uses GITHUB_TOKEN from .env. Saves response bodies only, never headers or
// the token, to .e2e-recordings/ in the main checkout (gitignored).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Octokit } from '@octokit/rest'
import { recordingFile, recordingsDir, repoRecordingFile } from '../lib/github/e2e/recordings.mts'

const PR_LIST = 'e2e/recorded-prs.json'
const PER_PAGE = 100

const fail = (message) => {
  process.stderr.write(`e2e:record: ${message}\n`)
  process.exit(1)
}

if (existsSync('.env')) process.loadEnvFile('.env')
if (!process.env.GITHUB_TOKEN) fail('GITHUB_TOKEN is not set (.env)')
if (!existsSync(PR_LIST)) fail(`${PR_LIST} not found`)

// A PR URL: https://github.com/<owner>/<repo>/pull/<number>
const toPr = (url) => {
  const [owner, repo, pull, number] = new URL(url).pathname.split('/').filter(Boolean)
  if (!owner || !repo || pull !== 'pull' || !Number(number))
    fail(`not a PR URL in ${PR_LIST}: ${url}`)
  return { owner, repo, pull_number: Number(number) }
}

const prs = JSON.parse(readFileSync(PR_LIST, 'utf8')).map(toPr)
if (prs.length === 0) fail(`${PR_LIST} lists no PRs`)

const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN })

// An HTTP error is recorded too (status and body), so a spec can cover it.
const capture = async (call) => {
  try {
    return { status: 200, data: await call() }
  } catch (error) {
    if (!error?.response) fail(`GitHub could not be reached: ${error?.message ?? error}`)
    return { status: error.response.status, data: error.response.data }
  }
}

mkdirSync(recordingsDir(), { recursive: true })
for (const pr of prs) {
  const pull = await capture(async () => (await octokit.pulls.get(pr)).data)
  const files = await capture(() =>
    octokit.paginate(octokit.pulls.listFiles, { ...pr, per_page: PER_PAGE }),
  )
  writeFileSync(
    recordingFile(pr.owner, pr.repo, pr.pull_number),
    `${JSON.stringify({ pull, files }, null, 2)}\n`,
  )
  process.stdout.write(
    `recorded ${pr.owner}/${pr.repo}#${pr.pull_number} (pull ${pull.status}, files ${files.status})\n`,
  )
}

// Each repository once, however many of its PRs are listed (S7-T35). No release is a 404,
// recorded like any other answer.
const repos = new Map(
  prs.map(({ owner, repo }) => [`${owner}/${repo}`.toLowerCase(), { owner, repo }]),
)
for (const { owner, repo } of repos.values()) {
  const repoResponse = await capture(async () => (await octokit.repos.get({ owner, repo })).data)
  const release = await capture(
    async () => (await octokit.repos.getLatestRelease({ owner, repo })).data,
  )
  writeFileSync(
    repoRecordingFile(owner, repo),
    `${JSON.stringify({ repo: repoResponse, release }, null, 2)}\n`,
  )
  process.stdout.write(
    `recorded ${owner}/${repo} (repo ${repoResponse.status}, release ${release.status})\n`,
  )
}
