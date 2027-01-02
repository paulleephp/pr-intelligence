// The AI eval's Part 2: `node scripts/ai-eval/part2/run-cli.mts --run <1-5> [--skip <n>]
// [--limit <n>] [--cases <n,n,…>] [--yes]`. Without --yes it only prints what would run. --skip
// leaves out the first n PRs and adds to the run's file; --cases sends only the PRs holding those
// findings (selection.ts). Each case goes to `claude -p` on the user's Claude plan, and the answers
// go to data/part2-run<k>.jsonl; upload-cli.mts sends them to Braintrust. See README.md.
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const { values } = parseArgs({
  options: {
    run: { type: 'string' },
    limit: { type: 'string' },
    skip: { type: 'string' },
    cases: { type: 'string' },
    yes: { type: 'boolean', default: false },
  },
})

// Vite loads the TypeScript code with the repo's `@` alias, as count.mts does.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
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
    values.skip === undefined ? undefined : Number(values.skip),
    values.cases?.split(',').map(Number),
  )
} finally {
  await vite.close()
}
