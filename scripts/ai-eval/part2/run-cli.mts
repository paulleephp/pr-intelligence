// S7-T16 Part 2: `node scripts/ai-eval/part2/run-cli.mts --run <1|2|3> [--limit <n>] [--yes]`.
// Without --yes it only prints what would run. Each case goes to `claude -p` on the user's Claude
// plan; BRAINTRUST_API_KEY comes from the user's shell. See README.md.
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const { values } = parseArgs({
  options: {
    run: { type: 'string' },
    limit: { type: 'string' },
    yes: { type: 'boolean', default: false },
  },
})

// Vite loads the TypeScript code with the repo's `@` alias, as count.mts does. Braintrust's SDK
// loads as a plain Node package: the server config bundles every package, which fails for it.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  ssr: { external: ['braintrust'] },
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { runPart2 } = await vite.ssrLoadModule('/scripts/ai-eval/part2/run.ts')
  await runPart2(
    Number(values.run),
    values.yes,
    values.limit === undefined ? undefined : Number(values.limit),
  )
} finally {
  await vite.close()
}
