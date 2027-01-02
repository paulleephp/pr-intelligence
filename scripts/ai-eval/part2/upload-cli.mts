// The AI eval's Part 2: `node scripts/ai-eval/part2/upload-cli.mts --run <1-5>`, after run-cli.mts.
// Logs data/part2-run<k>.jsonl as the run's Braintrust experiment. Needs BRAINTRUST_API_KEY in the
// user's shell; nothing is sent to Claude.
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const { values } = parseArgs({ options: { run: { type: 'string' } } })

// The Braintrust SDK loads as a plain Node package, as in ratings-cli.mts.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  ssr: { external: ['braintrust'] },
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { uploadPart2 } = await vite.ssrLoadModule('/scripts/ai-eval/part2/upload.ts')
  await uploadPart2(Number(values.run))
} finally {
  await vite.close()
}
