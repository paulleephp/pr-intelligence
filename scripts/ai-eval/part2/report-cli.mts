// The AI eval's Part 2: `node scripts/ai-eval/part2/report-cli.mts` prints the numbers for the runs
// exported so far and writes them to data/part2-report.json. No network and no keys.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { buildReport } = await vite.ssrLoadModule('/scripts/ai-eval/part2/report.ts')
  const { DATA_DIR, DATA_FILES_PART2 } = await vite.ssrLoadModule('/scripts/ai-eval/data-files.ts')
  const report = JSON.stringify(buildReport(), null, 2)
  writeFileSync(join(DATA_DIR, DATA_FILES_PART2.report), `${report}\n`)
  console.log(report)
} finally {
  await vite.close()
}
