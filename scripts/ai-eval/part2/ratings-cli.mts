// The AI eval's Part 2: `node scripts/ai-eval/part2/ratings-cli.mts --run <1-5>`, after rating a
// run in Braintrust. Needs BRAINTRUST_API_KEY in the user's shell.
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const { values } = parseArgs({ options: { run: { type: 'string' } } })

// The Braintrust SDK loads as a plain Node package, as in run-cli.mts.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  ssr: { external: ['braintrust'] },
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { exportRatings } = await vite.ssrLoadModule('/scripts/ai-eval/part2/ratings.ts')
  await exportRatings(Number(values.run))
} finally {
  await vite.close()
}
