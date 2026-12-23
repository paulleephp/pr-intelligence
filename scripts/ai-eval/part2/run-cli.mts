// S7-T16 Part 2: `node scripts/ai-eval/part2/run-cli.mts --run <1|2|3> [--yes]`. Without --yes it
// only prints the expected cost. Keys come from the user's shell (ANTHROPIC_API_KEY or
// `ant auth login`, and BRAINTRUST_API_KEY); see README.md.
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const { values } = parseArgs({
  options: { run: { type: 'string' }, yes: { type: 'boolean', default: false } },
})

// Vite loads the TypeScript code with the repo's `@` alias, as count.mts does. The two SDKs
// load as plain Node packages: the server config bundles every package, which fails for them.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  ssr: { external: ['@anthropic-ai/sdk', 'braintrust'] },
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { runPart2 } = await vite.ssrLoadModule('/scripts/ai-eval/part2/run.ts')
  await runPart2(Number(values.run), values.yes)
} finally {
  await vite.close()
}
