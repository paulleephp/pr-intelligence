// S7-T16 Part 1, step 2: reruns the counts from the saved GitHub data in data/ (fetch.mts, or
// `hf download`), with no network. Writes our analysis, each candidate finding and each payload
// to data/*.jsonl, and the numbers to summary.json. `node scripts/ai-eval/count.mts`
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { z } from 'zod'

// The saved records' fields this script reads, checked as they're read (S8-C26).
const prRecordSchema = z.object({
  repo: z.string(),
  number: z.number(),
  url: z.string(),
  fetchedAt: z.string(),
  skipped: z.string().optional(),
})

const rawFileSchema = z.object({
  filename: z.string(),
  status: z.string(),
  additions: z.number(),
  deletions: z.number(),
  patch: z.string().optional(),
})

const pullRecordSchema = z.object({
  repo: z.string(),
  number: z.number(),
  files: z.array(rawFileSchema),
})

type RawFile = z.infer<typeof rawFileSchema>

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
  const prs = z.array(prRecordSchema).parse(readJsonl(DATA_FILES.prs))
  const pullRecords = z.array(pullRecordSchema).parse(readJsonl(DATA_FILES.pulls))
  const pulls = new Map(pullRecords.map((pull) => [keyOf(pull), pull]))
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
