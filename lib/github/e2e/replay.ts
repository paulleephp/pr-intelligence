import type { Octokit } from '@octokit/rest'
import type { RecordedRequest } from '@/types/github/e2e'
import { readRecording } from './recordings.mjs'

// With E2E_RECORDINGS=1 (local e2e runs only, S7-T30), every GitHub request is answered from
// the recordings and nothing reaches GitHub. A request without a recording fails loudly.

interface RecordedCall {
  owner: string
  repo: string
  prNumber: number
  request: RecordedRequest
}

const fail = (message: string): never => {
  console.error(`e2e replay: ${message}`)
  throw new Error(message)
}

// The path, as /repos/<owner>/<repo>/pulls/<number> or the same with /files. Paginated calls
// arrive as a full URL rather than a route with parameters, so the path is read from the URL.
const toRecordedCall = (method: string, url: string): RecordedCall | null => {
  const [repos, owner, repo, pulls, number, files, ...rest] = new URL(url).pathname
    .split('/')
    .filter(Boolean)
  const isPull = method === 'GET' && repos === 'repos' && pulls === 'pulls' && Number(number) > 0
  if (!isPull || !owner || !repo || rest.length > 0) return null
  if (files === undefined) return { owner, repo, prNumber: Number(number), request: 'pull' }
  return files === 'files' ? { owner, repo, prNumber: Number(number), request: 'files' } : null
}

const readRecorded = ({ owner, repo, prNumber, request }: RecordedCall) => {
  try {
    return readRecording(owner, repo, prNumber)[request]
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
