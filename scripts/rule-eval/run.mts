// The rule eval: scores the deterministic rules against hand-labelled PR diffs, with no network.
// `node scripts/rule-eval/run.mts` prints the report; `--out <file>` also saves it (results/).
// `--update-baseline` rewrites baseline.json with today's false alarms and misses, keeping its notes.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const CASES_DIR = fileURLToPath(new URL('cases', import.meta.url))
const BASELINE_FILE = fileURLToPath(new URL('baseline.json', import.meta.url))
const OUT_FLAG = '--out'
const UPDATE_BASELINE_FLAG = '--update-baseline'

const readCases = (): unknown[] =>
  readdirSync(CASES_DIR)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => JSON.parse(readFileSync(join(CASES_DIR, name), 'utf8')))

const readBaseline = (): unknown =>
  existsSync(BASELINE_FILE) ? JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) : undefined

// Vite loads the TypeScript analysis code with the repo's `@` alias, as `pnpm run dev` does.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { runRuleEval } = await vite.ssrLoadModule('/lib/rule-eval/evaluate.ts')
  const cases = readCases()
  const report: string = runRuleEval(cases)
  process.stdout.write(report)
  const outIndex = process.argv.indexOf(OUT_FLAG)
  const outFile = outIndex === -1 ? undefined : process.argv[outIndex + 1]
  if (outFile) writeFileSync(outFile, report)

  if (process.argv.includes(UPDATE_BASELINE_FLAG)) {
    const { updatedBaseline } = await vite.ssrLoadModule('/lib/rule-eval/baseline.ts')
    writeFileSync(BASELINE_FILE, updatedBaseline(cases, readBaseline()))
    process.stdout.write(`\nUpdated scripts/rule-eval/baseline.json\n`)
  }
} catch (error) {
  console.error('Rule evaluation failed:', error)
  process.exitCode = 1
} finally {
  await vite.close()
}
