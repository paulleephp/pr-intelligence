// S7-T16 Part 1, step 2: reruns the counts from the saved GitHub data in data/ (fetch.mts, or
// `hf download`), with no network. Writes our analysis, each candidate finding and each payload
// to data/*.jsonl, and the numbers to summary.json. `node scripts/ai-eval/count.mts`
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

type PrRecord = { repo: string; number: number; url: string; fetchedAt: string; skipped?: string }
type RawFile = {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
}
type PullRecord = { repo: string; number: number; files: RawFile[] }

// The fields analyzeDiff reads, as lib/github/client.ts maps them (no patch → empty string).
const toChangedFile = ({ filename, status, additions, deletions, patch }: RawFile) => ({
  filename,
  status,
  additions,
  deletions,
  patch: patch ?? '',
})

const keyOf = ({ repo, number }: { repo: string; number: number }): string => `${repo}#${number}`

// Vite loads the TypeScript analysis code with the repo's `@` alias, as rule-eval does.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { evaluatePr } = await vite.ssrLoadModule('/scripts/ai-eval/eligibility.ts')
  const { summarize } = await vite.ssrLoadModule('/scripts/ai-eval/summary.ts')
  const { DATA_FILES, readJsonl, SELECTION, SUMMARY_FILE, writeJsonl } = await vite.ssrLoadModule(
    '/scripts/ai-eval/data-files.ts',
  )
  const prs = readJsonl(DATA_FILES.prs) as PrRecord[]
  const pulls = new Map(
    (readJsonl(DATA_FILES.pulls) as PullRecord[]).map((pull) => [keyOf(pull), pull]),
  )
  const picked = prs.filter((pr) => !pr.skipped)
  const results = picked.map(({ repo, number, url }) => {
    const files = (pulls.get(keyOf({ repo, number }))?.files ?? []).map(toChangedFile)
    return evaluatePr({ repo, number, url, files })
  })
  const ids = (r: { repo: string; number: number; url: string }) => ({
    repo: r.repo,
    number: r.number,
    url: r.url,
  })
  writeJsonl(
    DATA_FILES.analysis,
    results.map((r) => ({ ...ids(r), analysis: r.analysis })),
  )
  writeJsonl(
    DATA_FILES.findings,
    results.flatMap((r) => r.candidates.map((finding: object) => ({ ...ids(r), ...finding }))),
  )
  writeJsonl(
    DATA_FILES.payloads,
    results.map((r) => ({ ...ids(r), payloadBytes: r.payloadBytes, payload: r.payload })),
  )
  const summary = {
    fetchedAt: picked[0]?.fetchedAt,
    selection: SELECTION,
    skipped: prs.filter((pr) => pr.skipped).map(({ url, skipped }) => ({ url, skipped })),
    ...summarize(results),
  }
  writeFileSync(SUMMARY_FILE, `${JSON.stringify(summary, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
} catch (error) {
  console.error('Part 1 counts failed:', error)
  process.exitCode = 1
} finally {
  await vite.close()
}
