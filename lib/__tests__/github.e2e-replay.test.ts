/**
 * e2e replay (S7-T30, lib/github/e2e/recordings.ts and replay.ts): with E2E_RECORDINGS=1, client.ts
 * answers every GitHub request from the recordings and nothing reaches GitHub. Uses a real Octokit,
 * with fetch stubbed so any request that gets past the replay is caught. The production guard:
 * github.e2e-guard.test.ts.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recordingFile, recordingsDir } from '@/lib/github/e2e/recordings.mjs'
import { toGitHubErrorResponse } from '@/lib/github/errors'
import type { PrRecording } from '@/lib/types/github/e2e'

const PULL = {
  number: 2,
  title: '3. JS/TS only',
  body: 'Only JS and TS files.',
  state: 'open',
  merged: false,
  changed_files: 2,
  user: {
    login: 'someone',
    avatar_url: 'https://example.test/a.png',
    html_url: 'https://example.test/u',
  },
  created_at: '2026-12-16T10:00:00Z',
  updated_at: '2026-12-16T10:00:00Z',
  mergeable: true,
  labels: [],
  head: { repo: { url: 'https://example.test/head' } },
  base: { repo: { url: 'https://example.test/base', private: false }, ref: 'main' },
  html_url: 'https://github.com/Fixture-Owner/Fixtures/pull/2',
}

const FILES = [
  {
    filename: 'src/discount.ts',
    status: 'added',
    additions: 4,
    deletions: 0,
    patch: '@@ -0,0 +1 @@\n+x',
  },
  { filename: 'assets/logo.png', status: 'modified', additions: 0, deletions: 0 },
]

const RECORDING: PrRecording = {
  pull: { status: 200, data: PULL },
  files: { status: 200, data: FILES },
}

let dir: string
let fetchMock: ReturnType<typeof vi.fn>

const save = (name: string, recording: PrRecording) =>
  writeFileSync(join(dir, name), JSON.stringify(recording))

/** client.ts reads the flag at import, so it's imported fresh after the env is stubbed. */
const loadClient = async (flag: string | undefined) => {
  vi.stubEnv('E2E_RECORDINGS', flag)
  vi.resetModules()
  return import('@/lib/github/client')
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'e2e-recordings-'))
  vi.stubEnv('E2E_RECORDINGS_DIR', dir)
  fetchMock = vi.fn(async () => new Response('{"message":"network"}', { status: 500 }))
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  rmSync(dir, { recursive: true, force: true })
})

describe('recording files', () => {
  it('uses E2E_RECORDINGS_DIR when set', () => {
    expect(recordingsDir()).toBe(dir)
  })

  it('names the file owner__repo__number.json, lowercase', () => {
    expect(recordingFile('Fixture-Owner', 'Fixtures', 2)).toBe(
      join(dir, 'fixture-owner__fixtures__2.json'),
    )
  })

  it('without E2E_RECORDINGS_DIR, uses .e2e-recordings in the main checkout', () => {
    vi.stubEnv('E2E_RECORDINGS_DIR', '')
    expect(recordingsDir()).toMatch(/\/\.e2e-recordings$/)
    expect(recordingsDir()).not.toBe(dir)
  })
})

describe('replay on (E2E_RECORDINGS=1)', () => {
  it('answers pulls.get and pulls.listFiles from the recording, whatever the case of the URL', async () => {
    save('fixture-owner__fixtures__2.json', RECORDING)
    const client = await loadClient('1')

    const metadata = await client.fetchPRMetadata('Fixture-Owner', 'Fixtures', 2)
    expect(metadata).toMatchObject({ number: 2, title: '3. JS/TS only', state: 'open' })
    expect(await client.fetchPullForAnalysis('fixture-owner', 'fixtures', 2)).toEqual({
      changedFiles: 2,
      title: '3. JS/TS only',
      body: 'Only JS and TS files.',
      isPrivate: false,
    })
    expect(await client.fetchChangedFiles('Fixture-Owner', 'Fixtures', 2)).toEqual([
      {
        filename: 'src/discount.ts',
        status: 'added',
        additions: 4,
        deletions: 0,
        patch: '@@ -0,0 +1 @@\n+x',
      },
      { filename: 'assets/logo.png', status: 'modified', additions: 0, deletions: 0, patch: '' },
    ])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fails loudly on a missing recording, logs it and never calls GitHub', async () => {
    const client = await loadClient('1')

    await expect(client.fetchPRMetadata('owner', 'repo', 7)).rejects.toThrow(
      /No e2e recording for owner\/repo#7.*npm run e2e:record/,
    )
    expect(console.error).toHaveBeenCalledWith(
      expect.stringMatching(/^e2e replay: No e2e recording/),
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('replays a recorded 404 as an error the app maps to "PR not found"', async () => {
    save('owner__repo__404.json', {
      pull: { status: 404, data: { message: 'Not Found' } },
      files: { status: 404, data: { message: 'Not Found' } },
    })
    const client = await loadClient('1')

    const error = await client.fetchPRMetadata('owner', 'repo', 404).catch((e: unknown) => e)
    expect(error).toMatchObject({ status: 404, message: 'Not Found' })
    expect(toGitHubErrorResponse(error)).toMatchObject({
      status: 404,
      error: expect.stringMatching(/^PR not found/),
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fails on a GitHub route that has no recording kind', async () => {
    save('owner__repo__2.json', RECORDING)
    await loadClient('1')
    const { Octokit } = await import('@octokit/rest')
    const { replayFromRecordings } = await import('@/lib/github/e2e/replay')
    const octokit = new Octokit()
    replayFromRecordings(octokit)

    await expect(
      octokit.request('GET /repos/{owner}/{repo}/issues/{n}', {
        owner: 'owner',
        repo: 'repo',
        n: 2,
      }),
    ).rejects.toThrow(/no recording for GET .*\/repos\/owner\/repo\/issues\/2/)
    await expect(
      octokit.request('POST /repos/{owner}/{repo}/pulls/2', { owner: 'owner', repo: 'repo' }),
    ).rejects.toThrow(/no recording for POST/)
    await expect(
      octokit.request('GET /repos/{owner}/{repo}/pulls/2/commits', {
        owner: 'owner',
        repo: 'repo',
      }),
    ).rejects.toThrow(/no recording for GET/)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('replay off', () => {
  it.each([undefined, '', '0', 'true'])('calls GitHub when E2E_RECORDINGS is %o', async (flag) => {
    mkdirSync(dir, { recursive: true })
    save('owner__repo__2.json', RECORDING)
    const client = await loadClient(flag)

    await expect(client.fetchPRMetadata('owner', 'repo', 2)).rejects.toBeTruthy()
    expect(fetchMock).toHaveBeenCalled()
    expect(String(fetchMock.mock.calls[0][0])).toContain('/repos/owner/repo/pulls/2')
  })
})
