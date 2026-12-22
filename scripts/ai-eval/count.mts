// S7-T16 Part 1, step 2: reruns the counts from the saved GitHub data (data/raw/), with no
// network, and writes our analysis, each candidate finding, each payload and the summary to data/.
// `node scripts/ai-eval/count.mts` (after fetch.mts).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const DATA_DIR = fileURLToPath(new URL('data', import.meta.url))
const ANALYSIS_DIR = join(DATA_DIR, 'analysis')

type PickedPr = { repo: string; number: number; url: string; raw: string }
type RawFile = {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
}

const readJson = (file: string) => JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'))
const writeJson = (file: string, value: unknown): void =>
  writeFileSync(join(DATA_DIR, file), `${JSON.stringify(value, null, 2)}\n`)

// The fields analyzeDiff reads, as lib/github/client.ts maps them (no patch → empty string).
const toChangedFile = ({ filename, status, additions, deletions, patch }: RawFile) => ({
  filename,
  status,
  additions,
  deletions,
  patch: patch ?? '',
})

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
  mkdirSync(ANALYSIS_DIR, { recursive: true })
  const { prs } = readJson('prs.json') as { prs: PickedPr[] }
  const results = prs.map(({ repo, number, url, raw }) => {
    const files = (readJson(raw).files as RawFile[]).map(toChangedFile)
    const { analysis, ...result } = evaluatePr({ repo, number, url, files })
    writeJson(join('analysis', raw.replace('raw/', '')), analysis)
    return result
  })
  const pick = (key: string) =>
    results.map((r: Record<string, unknown>) => ({ url: r.url, [key]: r[key] }))
  writeJson('findings.json', pick('candidates'))
  writeJson(
    'payloads.json',
    results.map(({ url, payload, payloadBytes }) => ({ url, payloadBytes, payload })),
  )
  const summary = summarize(results)
  writeJson('summary.json', summary)
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
} catch (error) {
  console.error('Part 1 counts failed:', error)
  process.exitCode = 1
} finally {
  await vite.close()
}
