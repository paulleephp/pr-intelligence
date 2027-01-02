import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import type { PrRecording, RepoRecording } from '@/lib/types/github/e2e'

// Recorded GitHub responses for the e2e specs. Also imported by scripts/e2e-record.mjs, so this
// file uses Node built-ins and type-only imports.

// Gitignored, in the main checkout, so every worktree shares one set of recordings.
const RECORDINGS_FOLDER = '.e2e-recordings'

export const recordingsDir = (): string => {
  if (process.env.E2E_RECORDINGS_DIR) return resolve(process.env.E2E_RECORDINGS_DIR)
  const commonDir = execFileSync(
    'git',
    ['rev-parse', '--path-format=absolute', '--git-common-dir'],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    },
  ).trim()
  return join(dirname(commonDir), RECORDINGS_FOLDER)
}

// GitHub names ignore case, so the file name is lowercase.
export const recordingFile = (owner: string, repo: string, prNumber: number): string =>
  join(recordingsDir(), `${owner}__${repo}__${prNumber}.json`.toLowerCase())

export const missingRecordingMessage = (owner: string, repo: string, prNumber: number): string =>
  `No e2e recording for ${owner}/${repo}#${prNumber}. For a synthetic PR, run ` +
  '`pnpm run e2e:generate`; for a real one, add it to e2e/recorded-prs.json and run ' +
  '`pnpm run e2e:record`, or run `pnpm run e2e --live`.'

export const readRecording = (owner: string, repo: string, prNumber: number): PrRecording => {
  const file = recordingFile(owner, repo, prNumber)
  if (!existsSync(file)) throw new Error(missingRecordingMessage(owner, repo, prNumber))
  return JSON.parse(readFileSync(file, 'utf8')) as PrRecording
}

// The repository's own requests, which its PRs share: owner__repo.json.
export const repoRecordingFile = (owner: string, repo: string): string =>
  join(recordingsDir(), `${owner}__${repo}.json`.toLowerCase())

export const readRepoRecording = (owner: string, repo: string): RepoRecording => {
  const file = repoRecordingFile(owner, repo)
  if (!existsSync(file)) {
    throw new Error(
      `No e2e recording for the repository ${owner}/${repo}. Run \`pnpm run e2e:generate\`, ` +
        'or `pnpm run e2e:record` for a real one.',
    )
  }
  return JSON.parse(readFileSync(file, 'utf8')) as RepoRecording
}
