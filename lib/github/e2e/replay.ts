import type { Octokit } from '@octokit/rest'
import type { RecordedResponse } from '@/lib/types/github/e2e'
import { readRecording, readRepoRecording } from './recordings.mjs'

// With E2E_RECORDINGS=1 (local e2e runs only, S7-T30), every GitHub request is answered from
// the recordings and nothing reaches GitHub. A request without a recording fails loudly.

// Reads the recorded response for one request.
type RecordedCall = () => RecordedResponse

const fail = (message: string): never => {
  console.error(`e2e replay: ${message}`)
  throw new Error(message)
}

// What follows /repos/<owner>/<repo> in a repository request (S7-T35).
const REPO_PATH = ''
const LATEST_RELEASE_PATH = 'releases/latest'

// A PR request: pulls/<number>, or the same with /files.
const toPullCall = (owner: string, repo: string, rest: string[]): RecordedCall | null => {
  const [pulls, number, files, ...extra] = rest
  const prNumber = Number(number)
  if (pulls !== 'pulls' || !(prNumber > 0) || extra.length > 0) return null
  if (files === undefined) return () => readRecording(owner, repo, prNumber).pull
  return files === 'files' ? () => readRecording(owner, repo, prNumber).files : null
}

// The path, as /repos/<owner>/<repo> and what follows. Paginated calls arrive as a full URL
// rather than a route with parameters, so the path is read from the URL.
const toRecordedCall = (method: string, url: string): RecordedCall | null => {
  const [repos, owner, repo, ...rest] = new URL(url).pathname.split('/').filter(Boolean)
  if (method !== 'GET' || repos !== 'repos' || !owner || !repo) return null
  const path = rest.join('/')
  if (path === REPO_PATH) return () => readRepoRecording(owner, repo).repo
  if (path === LATEST_RELEASE_PATH) return () => readRepoRecording(owner, repo).release
  return toPullCall(owner, repo, rest)
}

const readRecorded = (call: RecordedCall): RecordedResponse => {
  try {
    return call()
  } catch (error) {
    return fail((error as Error).message)
  }
}

// Shaped like Octokit's RequestError, so lib/github/errors.ts maps it as it would GitHub's.
const recordedError = (status: number, data: unknown, url: string): Error => {
  const message = (data as { message?: string } | null)?.message ?? `GitHub answered ${status}`
  return Object.assign(new Error(message), { status, response: { status, data, headers: {}, url } })
}

export const replayFromRecordings = (client: Octokit): void => {
  client.hook.wrap('request', async (_request, options) => {
    const { method, url } = client.request.endpoint.parse(options)
    const call = toRecordedCall(method, url) ?? fail(`no recording for ${method} ${url}`)
    const { status, data } = readRecorded(call)
    if (status >= 400) throw recordedError(status, data, url)
    return { status, url, headers: {}, data }
  })
}
