// S8-C4: scans the saved PRs' test and fixture files for both halves of R007 (scan.ts), writes
// data/r007-findings.jsonl and data/r007-report.json, and prints the counts. No network.
// `node scripts/ai-eval/r007/scan-cli.mts`. Labels come from data/r007-labels.jsonl if it exists.
import { createServer } from 'vite'

const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { writeJson, writeJsonl } = await vite.ssrLoadModule('/scripts/ai-eval/data-files.ts')
  const { R007_FILES, readLabels, readSources } = await vite.ssrLoadModule(
    '/scripts/ai-eval/r007/sources.ts',
  )
  const { countScanned, scanPrs } = await vite.ssrLoadModule('/scripts/ai-eval/r007/scan.ts')
  const { buildReport } = await vite.ssrLoadModule('/scripts/ai-eval/r007/report.ts')
  const prs = readSources()
  const findings = scanPrs(prs)
  const report = buildReport(countScanned(prs), findings, readLabels())
  writeJsonl(R007_FILES.findings, findings)
  writeJson(R007_FILES.report, report)
  console.log(JSON.stringify(report, null, 2))
} catch (error) {
  console.error('The R007 scan failed:', error)
  process.exitCode = 1
} finally {
  await vite.close()
}
