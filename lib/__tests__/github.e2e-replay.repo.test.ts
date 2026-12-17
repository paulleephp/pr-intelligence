/**
 * e2e replay of the repository requests (S7-T35): repos.get and repos.getLatestRelease are
 * answered from owner__repo.json, which every PR of that repository shares. Uses a real Octokit
 * with replayFromRecordings, and fetch stubbed so any request that gets past the replay is caught.
 * The PR requests: github.e2e-replay.test.ts.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Octokit } from '@octokit/rest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { recordingFile, repoRecordingFile } from '@/lib/github/e2e/recordings.mjs'
import { replayFromRecordings } from '@/lib/github/e2e/replay'
import type { RepoRecording } from '@/lib/types/github/e2e'

const REPO = {
  full_name: 'Fixture-Owner/Fixtures',
  html_url: 'https://github.com/Fixture-Owner/Fixtures',
  stargazers_count: 3,
  forks_count: 1,
  description: 'Made-up fixture repository',
  homepage: null,
  topics: [],
}

const RELEASE = {
  name: 'First release',
  tag_name: 'v1.0.0',
  html_url: 'https://github.com/Fixture-Owner/Fixtures/releases/tag/v1.0.0',
  published_at: '2026-12-16T10:00:00Z',
}

const NOT_FOUND = { status: 404, data: { message: 'Not Found' } }

let dir: string
let fetchMock: ReturnType<typeof vi.fn>
let octokit: Octokit

const save = (name: string, recording: RepoRecording) =>
  writeFileSync(join(dir, name), JSON.stringify(recording))

const at = { owner: 'Fixture-Owner', repo: 'Fixtures' }

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'e2e-recordings-'))
  vi.stubEnv('E2E_RECORDINGS_DIR', dir)
  fetchMock = vi.fn(async () => new Response('{"message":"network"}', { status: 500 }))
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  octokit = new Octokit()
  replayFromRecordings(octokit)
})

afterEach(() => {
  expect(fetchMock).not.toHaveBeenCalled()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  rmSync(dir, { recursive: true, force: true })
})

describe('repository recording file', () => {
  it('names the file owner__repo.json, lowercase like the PR files', () => {
    expect(repoRecordingFile('Fixture-Owner', 'Fixtures')).toBe(
      join(dir, 'fixture-owner__fixtures.json'),
    )
  })

  it("doesn't share a name with any of the repository's PR files", () => {
    expect(repoRecordingFile('owner', 'repo')).not.toBe(recordingFile('owner', 'repo', 1))
  })
})

describe('replaying the repository requests', () => {
  it('answers repos.get and repos.getLatestRelease from the recording, whatever the case', async () => {
    save('fixture-owner__fixtures.json', {
      repo: { status: 200, data: REPO },
      release: { status: 200, data: RELEASE },
    })

    expect((await octokit.repos.get(at)).data).toEqual(REPO)
    expect((await octokit.repos.getLatestRelease(at)).data).toEqual(RELEASE)
    const lower = { owner: 'fixture-owner', repo: 'fixtures' }
    expect((await octokit.repos.get(lower)).data).toEqual(REPO)
  })

  // fetchPRMetadata (S7-T8) reads error.status: a 404 means no release, not a failure.
  it('replays a recorded 404 release as an error with status 404', async () => {
    save('fixture-owner__fixtures.json', { repo: { status: 200, data: REPO }, release: NOT_FOUND })

    const error = await octokit.repos.getLatestRelease(at).catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 404, response: { status: 404 }, message: 'Not Found' })
    expect((await octokit.repos.get(at)).data).toEqual(REPO)
  })

  it('fails loudly on a missing repository recording, naming npm run e2e:record', async () => {
    await expect(octokit.repos.get(at)).rejects.toThrow(
      /No e2e recording for the repository Fixture-Owner\/Fixtures.*npm run e2e:record/,
    )
    await expect(octokit.repos.getLatestRelease(at)).rejects.toThrow(/npm run e2e:record/)
    expect(console.error).toHaveBeenCalledWith(
      expect.stringMatching(/^e2e replay: No e2e recording for the repository/),
    )
  })

  it("doesn't answer a PR request from the repository recording", async () => {
    save('owner__repo.json', { repo: { status: 200, data: REPO }, release: NOT_FOUND })

    await expect(
      octokit.pulls.get({ owner: 'owner', repo: 'repo', pull_number: 2 }),
    ).rejects.toThrow(/No e2e recording for owner\/repo#2/)
  })

  it.each([
    'GET /repos/{owner}/{repo}/releases',
    'GET /repos/{owner}/{repo}/releases/latest/assets',
    'GET /repos/{owner}/{repo}/topics',
  ])('fails on another repository route: %s', async (route) => {
    save('owner__repo.json', { repo: { status: 200, data: REPO }, release: NOT_FOUND })

    await expect(octokit.request(route, { owner: 'owner', repo: 'repo' })).rejects.toThrow(
      /no recording for GET/,
    )
  })
})
